<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['SUPER_ADMIN', 'MERCHANT_OWNER', 'MERCHANT_STAFF', 'COMMERCIAL'])
                ->default('MERCHANT_STAFF')->change();
        });

        Schema::table('merchants', function (Blueprint $table) {
            $table->enum('status', ['active', 'inactive', 'suspended', 'pending_activation'])
                ->default('active')->change();
        });

        Schema::table('stands', function (Blueprint $table) {
            $table->foreignId('allocated_to_user_id')->nullable()->after('assigned_merchant_id')
                ->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('stands', function (Blueprint $table) {
            $table->dropConstrainedForeignId('allocated_to_user_id');
        });
        Schema::table('merchants', function (Blueprint $table) {
            $table->enum('status', ['active', 'inactive', 'suspended'])->default('active')->change();
        });
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['SUPER_ADMIN', 'MERCHANT_OWNER', 'MERCHANT_STAFF'])
                ->default('MERCHANT_STAFF')->change();
        });
    }
};
