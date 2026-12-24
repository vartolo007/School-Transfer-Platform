<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grade_seats', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('school_id')->constrained('schools')->restrictOnDelete();
            $table->unsignedTinyInteger('grade');
            $table->unsignedInteger('capacity');
            $table->unique(['school_id', 'grade'], 'one_seat_row_per_grade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grade_seats');
    }
};
