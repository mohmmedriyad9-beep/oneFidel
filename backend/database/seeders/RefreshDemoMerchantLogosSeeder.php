<?php

namespace Database\Seeders;

use App\Models\Merchant;
use App\Services\DemoMerchantLogoGenerator;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class RefreshDemoMerchantLogosSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment('local')) {
            throw new RuntimeException('RefreshDemoMerchantLogosSeeder is restricted to the local environment.');
        }

        $merchants = Merchant::query()->where('logo_path', 'like', 'demo-merchants/%')->get();
        foreach ($merchants as $merchant) {
            Storage::disk('public')->put(
                $merchant->logo_path,
                DemoMerchantLogoGenerator::svg($merchant->name, $merchant->category),
            );
        }

        $this->command?->info('Generated category-specific SVG logos for ' . $merchants->count() . ' demo merchants.');
    }
}
