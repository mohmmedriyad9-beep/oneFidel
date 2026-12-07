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
        Schema::create('reward_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')
                ->constrained('merchants')
                ->restrictOnDelete();
            $table->foreignId('loyalty_pass_id')
                ->constrained('loyalty_passes')
                ->restrictOnDelete();
            $table->foreignId('reward_id')
                ->nullable()
                ->constrained('rewards')
                ->nullOnDelete();
            $table->foreignId('transaction_id')
                ->unique()
                ->constrained('transactions')
                ->restrictOnDelete();
            $table->foreignId('redeemed_by_user_id')
                ->constrained('users')
                ->restrictOnDelete();
            $table->enum('mode', ['POINTS', 'TAMPONS']);
            $table->unsignedInteger('points_spent')->default(0);
            $table->decimal('discount_dh', 10, 2)->nullable();
            $table->unsignedInteger('cycle_number')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['merchant_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reward_redemptions');
    }
};
