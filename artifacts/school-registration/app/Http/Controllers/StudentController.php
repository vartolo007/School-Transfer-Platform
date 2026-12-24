<?php

namespace App\Http\Controllers;

use App\Models\Student;
use Illuminate\Http\Request;

class StudentController extends Controller
{
    public function index(Request $request)
    {
        abort_unless($request->user()->role === 'guardian', 403, 'ليس لديك صلاحية');

        $students = $request->user()->students()
            ->with(['enrollments' => fn ($q) => $q->where('status', 'active')->with('school')])
            ->orderBy('id')
            ->get();

        return response()->json($students->map(function (Student $student): array {
            $enrollment = $student->enrollments->first();

            return $student->only(['id', 'full_name', 'birth_date', 'gender']) + [
                'enrollment' => $enrollment ? [
                    'school_id' => $enrollment->school_id,
                    'school_name' => $enrollment->school->name,
                    'grade' => $enrollment->grade,
                ] : null,
            ];
        }));
    }
}
