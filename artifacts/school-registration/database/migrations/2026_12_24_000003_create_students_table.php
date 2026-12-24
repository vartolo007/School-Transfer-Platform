<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('students', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('guardian_id')->constrained('users')->restrictOnDelete();
            $table->string('full_name');
            $table->date('birth_date');
            $table->string('gender');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('students');
    }
};
