<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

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
