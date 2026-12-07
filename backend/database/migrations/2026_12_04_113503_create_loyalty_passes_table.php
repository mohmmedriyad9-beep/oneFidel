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
        Schema::create('loyalty_passes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')
                ->constrained('merchants')
                ->cascadeOnDelete();
            $table->foreignId('customer_id')
                ->constrained('customers')
                ->cascadeOnDelete();
            $table->foreignId('loyalty_program_id')
                ->constrained('loyalty_programs')
                ->restrictOnDelete();
            $table->string('pass_code', 40)->unique();
            $table->string('pass_token', 64)->unique();
            $table->string('referral_code', 30)->unique();
            $table->unsignedInteger('points_balance')->default(0);
            $table->unsignedTinyInteger('stamps_count')->default(0);
            $table->unsignedInteger('completed_cycles_count')->default(0);
            $table->string('google_wallet_object_id', 150)->nullable();
            $table->timestamp('last_visit_at')->nullable()->index();
            $table->timestamp('last_inactivity_notified_at')->nullable();
            $table->enum('status', ['active', 'suspended'])->default('active');
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['merchant_id', 'customer_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('loyalty_passes');
    }
};
