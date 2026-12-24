<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Application extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'type',
        'student_id',
        'to_school_id',
        'from_school_id',
        'grade',
        'status',
        'reason',
        'missing_documents',
        'due_at',
        'hold_expires_at',
    ];

    protected function casts(): array
    {
        return [
            'missing_documents' => 'array',
            'due_at' => 'datetime',
            'hold_expires_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function targetSchool(): BelongsTo
    {
        return $this->belongsTo(School::class, 'to_school_id');
    }

    public function sourceSchool(): BelongsTo
    {
        return $this->belongsTo(School::class, 'from_school_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(StatusHistory::class);
    }
}
