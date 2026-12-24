<?php

namespace App\Services;

use App\Models\Application;
use App\Models\Enrollment;
use App\Models\GradeSeat;
use App\Models\School;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * The only place where application statuses change.
 * Lock order is always: grade_seats row, then the application.
 */
class ApplicationWorkflow
{
    public const OPEN = ['submitted', 'no_objection', 'file_sent'];

    /** action => [type => [allowed from => new status]] */
    private const TRANSITIONS = [
        'accept' => [
            'registration' => ['submitted' => 'accepted', 'conditional' => 'accepted'],
            'transfer' => ['file_sent' => 'accepted'],
        ],
        'accept-conditionally' => ['registration' => ['submitted' => 'conditional']],
        'reject' => [
            'registration' => ['submitted' => 'rejected'],
            'transfer' => ['submitted' => 'rejected'],
        ],
        'no-objection' => ['transfer' => ['submitted' => 'no_objection']],
        'send-file' => ['transfer' => ['no_objection' => 'file_sent']],
    ];

    /** @param array<int, UploadedFile> $files */
    public function submit(User $guardian, array $data, array $files, array $fileTypes): Application
    {
        $stored = [];

        try {
            return DB::transaction(function () use ($guardian, $data, $files, $fileTypes, &$stored): Application {
                $this->lockSeats($data['to_school_id'], $data['grade']);

                $enrollment = Enrollment::where('student_id', $data['student_id'])->where('status', 'active')->first();
                $fromSchoolId = null;

                if ($data['type'] === 'registration') {
                    abort_if($enrollment !== null, 422, 'الطالب مقيد في مدرسة، قدّم طلب نقل');
                } else {
                    abort_if($enrollment === null, 422, 'لا يوجد قيد نشط لهذا الطالب');
                    abort_if($enrollment->school_id === (int) $data['to_school_id'], 422, 'الطالب مقيد في هذه المدرسة');
                    abort_if($enrollment->grade !== (int) $data['grade'], 422, 'يجب أن يكون النقل إلى صف الطالب الحالي');
                    $fromSchoolId = $enrollment->school_id;
                }

                $open = Application::where('student_id', $data['student_id'])->whereIn('status', self::OPEN)->exists();
                abort_if($open, 409, 'يوجد طلب مفتوح لهذا الطالب');

                $this->assertSeatAvailable($data['to_school_id'], $data['grade']);

                $application = Application::create([
                    'type' => $data['type'],
                    'student_id' => $data['student_id'],
                    'to_school_id' => $data['to_school_id'],
                    'from_school_id' => $fromSchoolId,
                    'grade' => $data['grade'],
                    'status' => 'submitted',
                ]);

                $this->storeDocuments($application, $guardian, $files, $fileTypes, $data['type'], $stored);
                $this->log($application, $guardian, null, 'submitted', 'أُرسل الطلب');

                return $application;
            });
        } catch (UniqueConstraintViolationException) {
            $this->discard($stored);
            abort(409, 'يوجد طلب مفتوح لهذا الطالب');
        } catch (Throwable $exception) {
            $this->discard($stored);
            throw $exception;
        }
    }

    /** Who may perform an action, regardless of the current status. */
    public function authorize(User $user, Application $application, string $action): void
    {
        $schoolId = $action === 'send-file' ? $application->from_school_id : $application->to_school_id;

        $allowed = $user->role === 'school'
            && $schoolId === $user->school_id
            && Application::visibleTo($user)->whereKey($application->id)->exists();

        abort_unless($allowed, 403, 'ليس لديك صلاحية');
    }

    /** @param array<int, UploadedFile> $files */
    public function perform(string $action, User $user, int $applicationId, array $data = [], array $files = [], array $fileTypes = []): Application
    {
        $stored = [];

        try {
            return DB::transaction(function () use ($action, $user, $applicationId, $data, $files, $fileTypes, &$stored): Application {
                // to_school_id and grade never change, so they can be read before locking.
                $target = Application::findOrFail($applicationId);
                $this->lockSeats($target->to_school_id, $target->grade);
                $application = Application::lockForUpdate()->findOrFail($applicationId);

                $this->authorize($user, $application, $action);

                $from = $application->status;
                $to = self::TRANSITIONS[$action][$application->type][$from] ?? null;
                abort_if($to === null, 409, 'لا يمكن تنفيذ هذه العملية على حالة الطلب الحالية');

                $note = match ($action) {
                    'accept' => $application->type === 'transfer' ? 'تأكيد استلام الملف' : 'قُبل الطلب',
                    'accept-conditionally' => 'قبول شرطي',
                    'reject' => $data['reason'],
                    'no-objection' => 'لا مانع',
                    'send-file' => 'أُرسل ملف النقل',
                };

                // A new seat is taken only here; accepting a transfer uses the seat already reserved.
                if (($from === 'submitted' && in_array($to, ['accepted', 'conditional'], true)) || $to === 'no_objection') {
                    $this->assertSeatAvailable($application->to_school_id, $application->grade);
                }

                if ($application->type === 'registration' && $from === 'submitted' && $to !== 'rejected') {
                    $this->enroll($application);
                }

                if ($application->type === 'transfer' && $to === 'accepted') {
                    // Close first, otherwise one_active_enrollment rejects the new row.
                    $closed = Enrollment::where('student_id', $application->student_id)
                        ->where('school_id', $application->from_school_id)
                        ->where('status', 'active')
                        ->update(['status' => 'closed']);
                    abort_if($closed !== 1, 409, 'قيد الطالب في المدرسة القديمة لم يعد نشطاً');
                    $this->enroll($application);
                }

                match ($action) {
                    'accept-conditionally' => $application->fill([
                        'missing_documents' => $data['missing_documents'],
                        'due_at' => $data['due_at'],
                    ]),
                    'reject' => $application->fill(['reason' => $data['reason']]),
                    'no-objection' => $application->fill(['hold_expires_at' => now()->addDays(7)]),
                    'send-file' => $this->storeDocuments($application, $user, $files, $fileTypes, 'transfer_file', $stored),
                    default => null,
                };

                $application->status = $to;
                $application->save();
                $this->log($application, $user, $from, $to, $note);

                return $application;
            });
        } catch (UniqueConstraintViolationException) {
            $this->discard($stored);
            abort(409, 'للطالب قيد نشط بالفعل');
        } catch (Throwable $exception) {
            $this->discard($stored);
            throw $exception;
        }
    }

    private function lockSeats(int|string $schoolId, int|string $grade): void
    {
        GradeSeat::where('school_id', $schoolId)->where('grade', $grade)->lockForUpdate()->first();
    }

    private function assertSeatAvailable(int|string $schoolId, int|string $grade): void
    {
        $school = School::query()->withAvailableSeatsForGrade((int) $grade)->where('schools.id', $schoolId)->first();
        abort_if((int) ($school?->available_seats ?? 0) < 1, 409, 'لا توجد شواغر لهذا الصف في المدرسة');
    }

    private function enroll(Application $application): void
    {
        Enrollment::create([
            'student_id' => $application->student_id,
            'school_id' => $application->to_school_id,
            'grade' => $application->grade,
            'status' => 'active',
        ]);
    }

    private function storeDocuments(Application $application, User $user, array $files, array $types, string $defaultType, array &$stored): void
    {
        foreach ($files as $index => $file) {
            $path = $file->store("applications/{$application->id}", 'local');
            abort_if($path === false, 500, 'تعذر حفظ الملف');
            $stored[] = $path;

            $application->documents()->create([
                'uploaded_by' => $user->id,
                'type' => $types[$index] ?? $defaultType,
                'path' => $path,
            ]);
        }
    }

    private function discard(array $paths): void
    {
        Storage::disk('local')->delete($paths);
    }

    private function log(Application $application, User $user, ?string $from, string $to, string $note): void
    {
        $application->statusHistories()->create([
            'user_id' => $user->id,
            'from_status' => $from,
            'to_status' => $to,
            'note' => $note,
        ]);
    }
}
