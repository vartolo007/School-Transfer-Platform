<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('applications', function (Blueprint $table): void {
            $table->id();
            $table->enum('type', ['registration', 'transfer']);
            $table->foreignId('student_id')->constrained('students')->restrictOnDelete();
            $table->foreignId('to_school_id')->constrained('schools')->restrictOnDelete();
            $table->foreignId('from_school_id')
                ->nullable()
                ->constrained('schools')
                ->nullOnDelete();
            $table->unsignedTinyInteger('grade');
            $table->enum('status', [
                'submitted',
                'accepted',
                'conditional',
                'rejected',
                'cancelled',
                'no_objection',
                'file_sent',
                'objected',
                'expired',
            ]);
            $table->text('reason')->nullable();
            $table->json('missing_documents')->nullable();
            $table->timestamp('due_at')->nullable();
            $table->timestamp('hold_expires_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('applications');
    }
};
