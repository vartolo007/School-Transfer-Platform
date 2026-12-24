<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(
            "CREATE UNIQUE INDEX one_active_enrollment ON enrollments (student_id) WHERE status = 'active'"
        );
        DB::statement(
            "CREATE UNIQUE INDEX one_open_application ON applications (student_id) WHERE status IN ('submitted', 'no_objection', 'file_sent')"
        );
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS one_open_application');
        DB::statement('DROP INDEX IF EXISTS one_active_enrollment');
    }
};
