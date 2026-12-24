<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\DB;

class School extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'name',
        'area',
        'address',
        'lat',
        'lng',
    ];

    public function scopeWithAvailableSeatsForGrade(Builder $query, int $grade): Builder
    {
        $activeEnrollmentCounts = DB::table('enrollments')
            ->select('school_id')
            ->selectRaw('COUNT(*) AS active_enrollments_count')
            ->where('grade', $grade)
            ->where('status', 'active')
            ->groupBy('school_id');

        $reservedTransferCounts = DB::table('applications')
            ->select('to_school_id as school_id')
            ->selectRaw('COUNT(*) AS reserved_transfer_applications_count')
            ->where('grade', $grade)
            ->where('type', 'transfer')
            ->whereIn('status', ['no_objection', 'file_sent'])
            ->groupBy('to_school_id');

        return $query
            ->leftJoin('grade_seats as requested_grade_seats', function (JoinClause $join) use ($grade): void {
                $join->on('requested_grade_seats.school_id', '=', 'schools.id')
                    ->where('requested_grade_seats.grade', '=', $grade);
            })
            ->leftJoinSub($activeEnrollmentCounts, 'active_enrollment_counts', function (JoinClause $join): void {
                $join->on('active_enrollment_counts.school_id', '=', 'schools.id');
            })
            ->leftJoinSub($reservedTransferCounts, 'reserved_transfer_counts', function (JoinClause $join): void {
                $join->on('reserved_transfer_counts.school_id', '=', 'schools.id');
            })
            ->select('schools.*')
            ->addSelect('requested_grade_seats.capacity as capacity')
            ->addSelect('active_enrollment_counts.active_enrollments_count')
            ->addSelect('reserved_transfer_counts.reserved_transfer_applications_count')
            ->selectRaw(
                'GREATEST(COALESCE(requested_grade_seats.capacity, 0) - '.
                'COALESCE(active_enrollment_counts.active_enrollments_count, 0) - '.
                'COALESCE(reserved_transfer_counts.reserved_transfer_applications_count, 0), 0) AS available_seats'
            );
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function gradeSeats(): HasMany
    {
        return $this->hasMany(GradeSeat::class);
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    public function receivedApplications(): HasMany
    {
        return $this->hasMany(Application::class, 'to_school_id');
    }

    public function sentApplications(): HasMany
    {
        return $this->hasMany(Application::class, 'from_school_id');
    }
}
