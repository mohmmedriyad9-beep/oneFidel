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
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')
                ->constrained('merchants')
                ->restrictOnDelete();
            $table->foreignId('loyalty_pass_id')
                ->constrained('loyalty_passes')
                ->restrictOnDelete();
            $table->foreignId('performed_by_user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->enum('type', [
                'earn_points',
                'earn_tampon',
                'redeem_points',
                'redeem_tampon_free',
                'referral_sponsor',
                'referral_welcome',
                'manual_adjustment',
            ]);
            $table->decimal('amount_dh', 10, 2)->nullable();
            $table->integer('points_delta')->default(0);
            $table->tinyInteger('stamps_delta')->default(0);
            $table->unsignedInteger('points_balance_after');
            $table->unsignedTinyInteger('stamps_count_after');
            $table->string('idempotency_key', 100)->nullable()->unique();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['loyalty_pass_id', 'created_at']);
            $table->index(['merchant_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
