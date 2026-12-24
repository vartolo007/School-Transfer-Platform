<?php

namespace App\Http\Controllers;

use App\Models\School;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $user = User::where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة']);
        }

        return response()->json([
            'token' => $user->createToken('web')->plainTextToken,
            'user' => $this->present($user),
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function me(Request $request)
    {
        return response()->json($this->present($request->user()));
    }

    private function present(User $user): array
    {
        $data = $user->only(['id', 'name', 'email', 'role', 'school_id']);

        if ($user->role !== 'school') {
            return $data;
        }

        $school = $user->school;
        $data['school'] = $school->only(['id', 'name', 'area']);
        $data['seats'] = $school->gradeSeats()->orderBy('grade')->pluck('grade')->map(function (int $grade) use ($school): array {
            $row = School::query()->withAvailableSeatsForGrade($grade)->where('schools.id', $school->id)->first();

            return [
                'grade' => $grade,
                'capacity' => (int) $row->capacity,
                'enrolled' => (int) $row->active_enrollments_count,
                'reserved' => (int) $row->reserved_transfer_applications_count,
                'free' => (int) $row->available_seats,
            ];
        })->all();

        return $data;
    }
}
