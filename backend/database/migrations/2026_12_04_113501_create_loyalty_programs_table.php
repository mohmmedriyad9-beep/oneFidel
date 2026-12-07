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
        Schema::create('loyalty_programs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')
                ->unique()
                ->constrained('merchants')
                ->cascadeOnDelete();
            $table->enum('mode', ['POINTS', 'TAMPONS']);
            $table->unsignedInteger('points_dh_unit')->nullable();
            $table->unsignedInteger('points_per_unit')->nullable();
            $table->unsignedTinyInteger('tampons_target')->nullable();
            $table->string('tampon_reward_label', 150)->nullable();
            $table->unsignedInteger('referral_sponsor_reward')->default(0);
            $table->unsignedInteger('referral_welcome_reward')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('loyalty_programs');
    }
};
