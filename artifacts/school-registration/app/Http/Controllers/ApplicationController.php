<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\Student;
use App\Services\ApplicationWorkflow;
use Illuminate\Http\Request;

class ApplicationController extends Controller
{
    public function __construct(private ApplicationWorkflow $workflow) {}

    public function index(Request $request)
    {
        $applications = Application::visibleTo($request->user())
            ->with(['student', 'targetSchool', 'sourceSchool'])
            ->orderByDesc('id')
            ->get();

        return response()->json($applications->map(fn (Application $a) => $this->present($a)));
    }

    public function show(Request $request, int $id)
    {
        return response()->json($this->details($this->findVisible($request, $id)));
    }

    public function store(Request $request)
    {
        abort_unless($request->user()->role === 'guardian', 403, 'ليس لديك صلاحية');

        $data = $request->validate([
            'type' => ['required', 'in:registration,transfer'],
            'student_id' => ['required', 'integer', 'exists:students,id'],
            'to_school_id' => ['required', 'integer', 'exists:schools,id'],
            'grade' => ['required', 'integer', 'between:1,12'],
        ] + $this->documentRules('required_if:type,registration'));

        abort_unless(Student::findOrFail($data['student_id'])->guardian_id === $request->user()->id, 403, 'ليس لديك صلاحية');

        $application = $this->workflow->submit(
            $request->user(), $data, $request->file('documents', []), $data['document_types'] ?? [],
        );

        return response()->json($this->details($application), 201);
    }

    public function action(Request $request, int $id, string $action)
    {
        $application = Application::findOrFail($id);
        // Permission first, so an outsider gets 403 rather than validation errors.
        $this->workflow->authorize($request->user(), $application, $action);

        $data = $request->validate(match ($action) {
            'accept-conditionally' => [
                'missing_documents' => ['required', 'array', 'min:1', 'max:20'],
                'missing_documents.*' => ['required', 'string', 'max:200'],
                'due_at' => ['required', 'date', 'after:now'],
            ],
            'reject' => ['reason' => ['required', 'string', 'max:1000']],
            'send-file' => $this->documentRules('required'),
            default => [],
        });

        $application = $this->workflow->perform(
            $action,
            $request->user(),
            $id,
            $data,
            $action === 'send-file' ? $request->file('documents', []) : [],
            $data['document_types'] ?? [],
        );

        return response()->json($this->details($application));
    }

    private function documentRules(string $presence): array
    {
        return [
            'documents' => [$presence, 'array', 'max:5'],
            'documents.*' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'extensions:jpg,jpeg,png,pdf', 'max:5120'],
            'document_types' => ['nullable', 'array', 'max:5'],
            'document_types.*' => ['required', 'string', 'max:100'],
        ];
    }

    private function findVisible(Request $request, int $id): Application
    {
        $application = Application::findOrFail($id);
        abort_unless(Application::visibleTo($request->user())->whereKey($id)->exists(), 403, 'ليس لديك صلاحية');

        return $application;
    }

    private function present(Application $a): array
    {
        return [
            'id' => $a->id,
            'type' => $a->type,
            'status' => $a->status,
            'grade' => $a->grade,
            'student' => $a->student->only(['id', 'full_name', 'birth_date', 'gender']),
            'to_school' => $a->targetSchool->only(['id', 'name']),
            'from_school' => $a->sourceSchool?->only(['id', 'name']),
            'reason' => $a->reason,
            'missing_documents' => $a->missing_documents,
            'due_at' => $a->due_at?->toIso8601String(),
            'hold_expires_at' => $a->hold_expires_at?->toIso8601String(),
        ];
    }

    private function details(Application $application): array
    {
        $application->load(['student', 'targetSchool', 'sourceSchool', 'documents', 'statusHistories.user']);

        return $this->present($application) + [
            'documents' => $application->documents->sortBy('id')->values()->map(fn ($d) => [
                'id' => $d->id,
                'type' => $d->type,
                'url' => "/api/documents/{$d->id}",
            ]),
            'history' => $application->statusHistories->sortBy('id')->values()->map(fn ($h) => [
                'from_status' => $h->from_status,
                'to_status' => $h->to_status,
                'note' => $h->note,
                'user' => $h->user?->name,
                'created_at' => $h->created_at->toIso8601String(),
            ]),
        ];
    }
}
