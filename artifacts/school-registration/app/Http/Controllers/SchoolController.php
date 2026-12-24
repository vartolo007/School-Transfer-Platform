<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\School;
use App\Models\Student;
use Illuminate\Http\Request;

class SchoolController extends Controller
{
    private const GRADES = [1 => 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];

    public function index(Request $request)
    {
        $data = $request->validate([
            'grade' => ['required', 'integer', 'between:1,12'],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $schools = School::query()->withAvailableSeatsForGrade((int) $data['grade'])
            ->when($data['q'] ?? null, fn ($query, $q) => $query->where('schools.name', 'ilike', '%'.addcslashes($q, '%_\\').'%'))
            ->orderBy('schools.name')
            ->get();

        return response()->json($schools->map(fn (School $school) => $this->present($school)));
    }

    public function suggestions(Request $request)
    {
        abort_unless($request->user()->role === 'guardian', 403, 'ليس لديك صلاحية');

        $data = $request->validate([
            'grade' => ['required', 'integer', 'between:1,12'],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'student_id' => ['nullable', 'integer', 'exists:students,id'],
        ]);
        $grade = (int) $data['grade'];
        $currentSchoolId = null;

        if (! empty($data['student_id'])) {
            $student = Student::findOrFail($data['student_id']);
            abort_unless($student->guardian_id === $request->user()->id, 403, 'ليس لديك صلاحية');
            $currentSchoolId = Enrollment::where('student_id', $student->id)->where('status', 'active')->value('school_id');
        }

        $schools = School::query()->withAvailableSeatsForGrade($grade)->get()
            ->filter(fn (School $s) => $s->available_seats > 0 && $s->id !== $currentSchoolId)
            ->map(fn (School $s) => $this->present($s) + [
                'distance_km' => round($this->distanceKm((float) $data['lat'], (float) $data['lng'], (float) $s->lat, (float) $s->lng), 1),
            ])
            // Nearest first; equal (displayed) distance: more free seats first.
            ->sortBy([['distance_km', 'asc'], ['available_seats', 'desc']])
            ->values();

        $first = $schools->first();

        return response()->json([
            'schools' => $schools,
            'suggestion' => $first ? [
                'school_id' => $first['id'],
                'reason' => sprintf(
                    'الأقرب إليك وفيها شاغر: %.1f كم تقريباً، %s للصف %s',
                    $first['distance_km'],
                    $this->seatsText($first['available_seats']),
                    self::GRADES[$grade],
                ),
            ] : null,
            'message' => $first ? null : 'لا توجد شواغر لهذا الصف حالياً',
        ]);
    }

    private function present(School $school): array
    {
        return [
            'id' => $school->id,
            'name' => $school->name,
            'area' => $school->area,
            'address' => $school->address,
            'lat' => (float) $school->lat,
            'lng' => (float) $school->lng,
            'available_seats' => (int) $school->available_seats,
        ];
    }

    private function distanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $a = sin(deg2rad($lat2 - $lat1) / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin(deg2rad($lng2 - $lng1) / 2) ** 2;

        return 6371 * 2 * asin(min(1, sqrt($a)));
    }

    private function seatsText(int $count): string
    {
        return match (true) {
            $count === 1 => 'مقعد واحد',
            $count === 2 => 'مقعدان',
            $count <= 10 => "{$count} مقاعد",
            default => "{$count} مقعداً",
        };
    }
}
