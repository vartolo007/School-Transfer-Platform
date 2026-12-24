<?php

namespace Database\Seeders;

use App\Models\Enrollment;
use App\Models\GradeSeat;
use App\Models\School;
use App\Models\Student;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SchoolDemoSeeder extends Seeder
{
    public function run(): void
    {
        $schoolSpecs = [
            'الياسمين' => [
                'lat' => 33.5036,
                'lng' => 36.2500,
                'capacities' => [1 => 2, 4 => 3],
            ],
            'الأمل' => [
                'lat' => 33.5000,
                'lng' => 36.2586,
                'capacities' => [1 => 0, 4 => 0],
            ],
            'النور' => [
                'lat' => 33.4892,
                'lng' => 36.2500,
                'capacities' => [1 => 3, 4 => 2],
            ],
            'السنديان' => [
                'lat' => 33.5000,
                'lng' => 36.2295,
                'capacities' => [1 => 3, 4 => 2],
            ],
            'الغوطة' => [
                'lat' => 33.5234,
                'lng' => 36.2500,
                'capacities' => [1 => 1, 4 => 0],
            ],
            'بردى' => [
                'lat' => 33.5000,
                'lng' => 36.2856,
                'capacities' => [1 => 4, 4 => 3],
            ],
        ];

        $schools = [];
        $addressNumber = 1;

        foreach ($schoolSpecs as $name => $spec) {
            $school = School::updateOrCreate(
                ['name' => $name],
                [
                    'area' => 'المزة',
                    'address' => "عنوان تجريبي {$addressNumber}، المزة، دمشق",
                    'lat' => $spec['lat'],
                    'lng' => $spec['lng'],
                ],
            );

            $schools[$name] = $school;
            $addressNumber++;

            foreach ($spec['capacities'] as $grade => $capacity) {
                GradeSeat::updateOrCreate(
                    [
                        'school_id' => $school->id,
                        'grade' => $grade,
                    ],
                    ['capacity' => $capacity],
                );
            }
        }

        $password = Hash::make('password');

        $parent = User::updateOrCreate(
            ['email' => 'parent@demo.test'],
            [
                'name' => 'أم أحمد',
                'password' => $password,
                'role' => 'guardian',
                'school_id' => null,
            ],
        );

        User::updateOrCreate(
            ['email' => 'yasmin@demo.test'],
            [
                'name' => 'موظف الياسمين',
                'password' => $password,
                'role' => 'school',
                'school_id' => $schools['الياسمين']->id,
            ],
        );

        User::updateOrCreate(
            ['email' => 'nour@demo.test'],
            [
                'name' => 'موظف النور',
                'password' => $password,
                'role' => 'school',
                'school_id' => $schools['النور']->id,
            ],
        );

        $fillerGuardian = User::updateOrCreate(
            ['email' => 'filler.guardian@demo.test'],
            [
                'name' => 'ولي تجريبي',
                'password' => $password,
                'role' => 'guardian',
                'school_id' => null,
            ],
        );

        $ahmad = Student::updateOrCreate(
            [
                'guardian_id' => $parent->id,
                'full_name' => 'أحمد',
            ],
            [
                'birth_date' => now()->subYears(6)->toDateString(),
                'gender' => 'ذكر',
            ],
        );

        $layan = Student::updateOrCreate(
            [
                'guardian_id' => $parent->id,
                'full_name' => 'ليان',
            ],
            [
                'birth_date' => now()->subYears(9)->toDateString(),
                'gender' => 'أنثى',
            ],
        );

        Enrollment::updateOrCreate(
            ['student_id' => $layan->id],
            [
                'school_id' => $schools['الياسمين']->id,
                'grade' => 4,
                'status' => 'active',
            ],
        );

        $fillerAssignments = [
            ['school' => 'الياسمين', 'grade' => 1],
            ['school' => 'الياسمين', 'grade' => 1],
            ['school' => 'الياسمين', 'grade' => 4],
            ['school' => 'النور', 'grade' => 1],
            ['school' => 'النور', 'grade' => 4],
        ];

        foreach ($fillerAssignments as $index => $assignment) {
            $student = Student::updateOrCreate(
                [
                    'guardian_id' => $fillerGuardian->id,
                    'full_name' => 'طالب تجريبي '.($index + 1),
                ],
                [
                    'birth_date' => '2015-01-01',
                    'gender' => 'غير محدد',
                ],
            );

            Enrollment::updateOrCreate(
                ['student_id' => $student->id],
                [
                    'school_id' => $schools[$assignment['school']]->id,
                    'grade' => $assignment['grade'],
                    'status' => 'active',
                ],
            );
        }
    }
}
