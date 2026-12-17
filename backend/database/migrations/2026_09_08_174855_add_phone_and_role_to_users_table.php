<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * This legacy migration is superseded by the current merchant account
     * migrations, which define the user role and phone columns separately.
     */
    public function up(): void
    {
        // The later canonical migrations own these user columns.
    }

    public function down(): void
    {
        // Do not remove columns managed by the canonical migrations.
    }
};
