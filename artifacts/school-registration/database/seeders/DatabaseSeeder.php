<?php

namespace Database\Seeders;

use App\Models\School;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Demo data only for an empty database; all or nothing.
        if (School::query()->exists()) {
            return;
        }

        DB::transaction(fn () => $this->call(SchoolDemoSeeder::class));
    }
}
