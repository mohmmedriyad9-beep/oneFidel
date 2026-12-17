<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('otp_verifications', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->after('merchant_id')->constrained('users')->cascadeOnDelete();
            $table->index(['user_id', 'identifier', 'verified_at']);
        });
    }

    public function down(): void
    {
        Schema::table('otp_verifications', function (Blueprint $table) {
            $table->dropIndex(['user_id', 'identifier', 'verified_at']);
            $table->dropConstrainedForeignId('user_id');
        });
    }
};
