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
        Schema::create('stand_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stand_id')
                ->constrained('stands')
                ->cascadeOnDelete();
            $table->foreignId('merchant_id')
                ->constrained('merchants')
                ->cascadeOnDelete();
            $table->foreignId('assigned_by')
                ->constrained('users')
                ->restrictOnDelete();
            $table->timestamp('assigned_at');
            $table->foreignId('unassigned_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('unassigned_at')->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['stand_id', 'unassigned_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('stand_assignments');
    }
};
