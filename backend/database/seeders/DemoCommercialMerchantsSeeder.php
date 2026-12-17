<?php

namespace Database\Seeders;

use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use App\Models\Reward;
use App\Models\Stand;
use App\Models\User;
use App\Services\DemoMerchantLogoGenerator;
use App\Services\StandManagementService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class DemoCommercialMerchantsSeeder extends Seeder
{
    private const CITIES = [
        'Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Agadir', 'Fès', 'Meknès',
        'Oujda', 'Tétouan', 'Kénitra', 'Essaouira', 'Safi', 'El Jadida', 'Nador',
        'Chefchaouen', 'Béni Mellal', 'Ouarzazate', 'Taza', 'Laâyoune', 'Dakhla',
    ];

    private const BUSINESS_TYPES = [
        ['Café', 'cafe'], ['Restaurant', 'restaurant'], ['Barber House', 'barbershop'],
        ['Lila Beauty', 'beauty_salon'], ['Urban Wear', 'clothing'], ['Souk Express', 'supermarket'],
        ['Wash & Go', 'car_wash'], ['Pain d’Or', 'bakery'], ['Douceurs', 'pastry_shop'],
        ['FitZone', 'gym'], ['Para Santé', 'pharmacy'], ['Kitab House', 'bookstore'],
        ['Riad Nour', 'hotel'], ['TechnoCasa', 'electronics'], ['Fleur de Lune', 'florist'],
        ['Optique Al Amal', 'optical'], ['Oasis Spa', 'spa'], ['Bijoux Tiziri', 'jewelry'],
        ['Medina Grill', 'fast_food'], ['Jouets L’Enfant', 'toy_store'], ['Green Market', 'grocery'],
        ['Maison des Pattes', 'pet_store'],
    ];

    public function run(StandManagementService $standService): void
    {
        if (!app()->environment('local')) {
            throw new RuntimeException('DemoCommercialMerchantsSeeder is restricted to the local environment.');
        }

        $commercials = User::query()->where('role', User::ROLE_COMMERCIAL)->orderBy('id')->get();
        if ($commercials->count() !== 4) {
            throw new RuntimeException('Expected exactly four commercial accounts before seeding demo merchants.');
        }

        $admin = User::query()->where('role', User::ROLE_SUPER_ADMIN)->orderBy('id')->firstOrFail();
        mt_srand(20261216);
        $targets = $commercials->mapWithKeys(fn (User $commercial) => [$commercial->id => mt_rand(10, 30)]);
        $existingStands = $commercials->mapWithKeys(fn (User $commercial) => [
            $commercial->id => Stand::query()->where('allocated_to_user_id', $commercial->id)
                ->where('status', Stand::STATUS_AVAILABLE)->orderBy('stand_code')->get(),
        ]);
        $password = Hash::make('Demo@2026');
        $ownerNumber = 0;

        foreach ($commercials as $commercial) {
            $prefix = 'demo-eq-' . $commercial->id . '-';
            $existingCount = Merchant::query()->where('onboarded_by_user_id', $commercial->id)
                ->where('slug', 'like', $prefix . '%')->count();
            $target = $targets[$commercial->id];
            $toCreate = max(0, $target - $existingCount);

            DB::transaction(function () use ($commercial, $admin, $standService, $existingStands, $password, $prefix, $existingCount, $toCreate, &$ownerNumber): void {
                $available = $existingStands[$commercial->id];
                $newStandCount = max(0, $toCreate - $available->count());
                if ($newStandCount > 0) {
                    $newStands = $standService->createBatch($newStandCount, $admin);
                    foreach ($newStands as $stand) {
                        $standService->allocateToCommercial($stand, $commercial, $admin);
                    }
                    $available = $available->concat($newStands);
                }

                $standIndex = 0;
                for ($index = $existingCount + 1; $index <= $existingCount + $toCreate; $index++) {
                    [$brand, $category] = self::BUSINESS_TYPES[mt_rand(0, count(self::BUSINESS_TYPES) - 1)];
                    $city = self::CITIES[mt_rand(0, count(self::CITIES) - 1)];
                    $name = $brand . ' ' . $city . ' ' . sprintf('%02d', $index);
                    $slug = $prefix . sprintf('%02d', $index);
                    $createdAt = Carbon::now()->subDays(mt_rand(1, 365));
                    $stand = $available[$standIndex++];

                    $merchant = Merchant::create([
                        'name' => $name,
                        'slug' => $slug,
                        'category' => $category,
                        'phone' => '+212520' . sprintf('%06d', 800000 + $commercial->id * 100 + $index),
                        'email' => 'contact-' . $slug . '@onefidel.test',
                        'address' => 'Centre-ville',
                        'city' => $city,
                        'logo_path' => 'demo-merchants/' . $slug . '.svg',
                        'latitude' => null,
                        'longitude' => null,
                        'geofence_message' => 'Bienvenue chez ' . $name,
                        'work_start_time' => '09:00:00',
                        'work_end_time' => '22:00:00',
                        'status' => Merchant::STATUS_ACTIVE,
                        'onboarded_by_user_id' => $commercial->id,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ]);

                    $ownerNumber++;
                    User::create([
                        'name' => 'Propriétaire ' . $name,
                        'email' => 'owner-' . $slug . '@onefidel.test',
                        'phone' => '06' . sprintf('%08d', 70000000 + $ownerNumber),
                        'email_verified_at' => $createdAt,
                        'password' => $password,
                        'role' => User::ROLE_MERCHANT_OWNER,
                        'merchant_id' => $merchant->id,
                        'is_active' => true,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ]);

                    $mode = mt_rand(0, 1) === 0 ? LoyaltyProgram::MODE_POINTS : LoyaltyProgram::MODE_TAMPONS;
                    $program = LoyaltyProgram::create([
                        'merchant_id' => $merchant->id,
                        'mode' => $mode,
                        'points_dh_unit' => $mode === LoyaltyProgram::MODE_POINTS ? 10 : null,
                        'points_per_unit' => $mode === LoyaltyProgram::MODE_POINTS ? mt_rand(1, 4) : null,
                        'tampons_target' => $mode === LoyaltyProgram::MODE_TAMPONS ? mt_rand(6, 10) : null,
                        'tampon_reward_label' => $mode === LoyaltyProgram::MODE_TAMPONS ? 'Cadeau fidélité' : null,
                        'referral_sponsor_reward' => $mode === LoyaltyProgram::MODE_POINTS ? 20 : 1,
                        'referral_welcome_reward' => $mode === LoyaltyProgram::MODE_POINTS ? 20 : 1,
                        'is_active' => true,
                    ]);

                    Reward::create([
                        'merchant_id' => $merchant->id,
                        'title' => $mode === LoyaltyProgram::MODE_POINTS ? 'Réduction 10 DH' : 'Cadeau fidélité',
                        'description' => 'Récompense de fidélité chez ' . $name,
                        'points_required' => $mode === LoyaltyProgram::MODE_POINTS ? 100 : 0,
                        'discount_dh' => $mode === LoyaltyProgram::MODE_POINTS ? 10 : null,
                        'is_active' => true,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ]);

                    Storage::disk('public')->put('demo-merchants/' . $slug . '.svg', DemoMerchantLogoGenerator::svg($name, $category));
                    $standService->assignToMerchant(
                        stand: $stand,
                        merchant: $merchant,
                        actor: $commercial,
                        notes: 'Commerce de démonstration créé par ' . $commercial->name,
                    );
                }
            });

            $this->command?->info($commercial->name . ' : ' . $targets[$commercial->id] . ' commerces de démonstration.');
        }
    }

}
