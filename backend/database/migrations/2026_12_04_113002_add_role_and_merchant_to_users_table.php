<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['SUPER_ADMIN', 'MERCHANT_OWNER', 'MERCHANT_STAFF'])
                ->default('MERCHANT_STAFF')
                ->after('password')
                ->index();
            $table->foreignId('merchant_id')
                ->nullable()
                ->after('role')
                ->constrained('merchants')
                ->nullOnDelete();
            $table->boolean('is_active')
                ->default(true)
                ->after('merchant_id');
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('merchant_id');
            $table->dropColumn(['role', 'is_active', 'deleted_at']);
        });
    }
};
