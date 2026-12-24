<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $statuses = [
            'submitted',
            'accepted',
            'conditional',
            'rejected',
            'cancelled',
            'no_objection',
            'file_sent',
            'objected',
            'expired',
        ];

        Schema::create('status_histories', function (Blueprint $table) use ($statuses): void {
            $table->id();
            $table->foreignId('application_id')->constrained('applications')->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('from_status', $statuses)->nullable(); // null on first submission
            $table->enum('to_status', $statuses);
            $table->text('note');
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('status_histories');
    }
};
