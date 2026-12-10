<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->time('work_start_time')->nullable()->after('merchant_id');
            $table->time('work_end_time')->nullable()->after('work_start_time');
        });

        // Existing cashiers keep the merchant hours they were already restricted by.
        DB::table('users')
            ->where('role', 'MERCHANT_STAFF')
            ->orderBy('id')
            ->chunkById(100, function ($cashiers) {
                foreach ($cashiers as $cashier) {
                    $merchant = DB::table('merchants')
                        ->where('id', $cashier->merchant_id)
                        ->first(['work_start_time', 'work_end_time']);

                    if ($merchant) {
                        DB::table('users')->where('id', $cashier->id)->update([
                            'work_start_time' => $merchant->work_start_time,
                            'work_end_time' => $merchant->work_end_time,
                        ]);
                    }
                }
            });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['work_start_time', 'work_end_time']);
        });
    }
};
