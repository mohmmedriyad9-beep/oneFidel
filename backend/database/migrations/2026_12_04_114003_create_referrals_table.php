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
        Schema::create('referrals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')
                ->constrained('merchants')
                ->cascadeOnDelete();
            $table->foreignId('sponsor_pass_id')
                ->constrained('loyalty_passes')
                ->cascadeOnDelete();
            $table->foreignId('referred_pass_id')
                ->unique()
                ->constrained('loyalty_passes')
                ->cascadeOnDelete();
            $table->enum('status', ['pending_first_purchase', 'rewarded', 'rejected'])
                ->default('pending_first_purchase')
                ->index();
            $table->unsignedInteger('sponsor_reward_value')->default(0);
            $table->unsignedInteger('welcome_reward_value')->default(0);
            $table->foreignId('qualifying_transaction_id')
                ->nullable()
                ->constrained('transactions')
                ->nullOnDelete();
            $table->timestamp('rewarded_at')->nullable();
            $table->timestamps();

            $table->index(['merchant_id', 'sponsor_pass_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('referrals');
    }
};
