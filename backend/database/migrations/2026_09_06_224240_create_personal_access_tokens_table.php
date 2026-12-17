<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * This duplicate migration is intentionally a no-op. The Sanctum token table
     * is created by the canonical 2026_12_02 migration in this project.
     */
    public function up(): void
    {
        // The later canonical migration owns this table.
    }

    public function down(): void
    {
        // Do not remove a table managed by the canonical migration.
    }
};
