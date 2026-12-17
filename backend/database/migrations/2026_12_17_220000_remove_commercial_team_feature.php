<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $commercialIds = DB::table('users')->where('role', 'COMMERCIAL')->pluck('id')->all();

        if ($commercialIds !== []) {
            $emails = DB::table('users')->whereIn('id', $commercialIds)->pluck('email')->filter()->all();

            DB::table('personal_access_tokens')
                ->where('tokenable_type', 'App\\Models\\User')
                ->whereIn('tokenable_id', $commercialIds)
                ->delete();

            if (Schema::hasTable('sessions')) {
                DB::table('sessions')->whereIn('user_id', $commercialIds)->delete();
            }

            if ($emails !== [] && Schema::hasTable('password_reset_tokens')) {
                DB::table('password_reset_tokens')->whereIn('email', $emails)->delete();
            }

            DB::table('stand_assignments')->whereIn('assigned_by', $commercialIds)->delete();
            DB::table('users')->whereIn('id', $commercialIds)->delete();
        }

        Schema::table('merchants', function (Blueprint $table) {
            $table->dropConstrainedForeignId('onboarded_by_user_id');
        });

        Schema::table('stands', function (Blueprint $table) {
            $table->dropConstrainedForeignId('allocated_to_user_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['SUPER_ADMIN', 'MERCHANT_OWNER', 'MERCHANT_STAFF'])
                ->default('MERCHANT_STAFF')->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['SUPER_ADMIN', 'MERCHANT_OWNER', 'MERCHANT_STAFF', 'COMMERCIAL'])
                ->default('MERCHANT_STAFF')->change();
        });

        Schema::table('merchants', function (Blueprint $table) {
            $table->foreignId('onboarded_by_user_id')->nullable()->constrained('users')->nullOnDelete();
        });

        Schema::table('stands', function (Blueprint $table) {
            $table->foreignId('allocated_to_user_id')->nullable()->after('assigned_merchant_id')
                ->constrained('users')->nullOnDelete();
        });
    }
};
