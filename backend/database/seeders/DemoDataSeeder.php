<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\DemoMerchantLogoGenerator;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class DemoDataSeeder extends Seeder
{
    private const BUSINESSES = [
        ['name' => 'Café Atlas', 'slug' => 'cafe-atlas', 'category' => 'cafe', 'city' => 'Casablanca', 'address' => 'Maarif', 'initials' => 'CA', 'colors' => ['#5B3DF5', '#19C37D']],
        ['name' => 'Dar Zayna', 'slug' => 'dar-zayna', 'category' => 'restaurant', 'city' => 'Rabat', 'address' => 'Agdal', 'initials' => 'DZ', 'colors' => ['#B45309', '#FBBF24']],
        ['name' => 'Urban Wear', 'slug' => 'urban-wear', 'category' => 'clothing', 'city' => 'Marrakech', 'address' => 'Guéliz', 'initials' => 'UW', 'colors' => ['#111827', '#A78BFA']],
        ['name' => 'Lila Beauty', 'slug' => 'lila-beauty', 'category' => 'beauty_salon', 'city' => 'Tanger', 'address' => 'Iberia', 'initials' => 'LB', 'colors' => ['#BE185D', '#F9A8D4']],
        ['name' => 'Souk Express', 'slug' => 'souk-express', 'category' => 'supermarket', 'city' => 'Agadir', 'address' => 'Talborjt', 'initials' => 'SE', 'colors' => ['#15803D', '#86EFAC']],
        ['name' => 'Pain d’Or', 'slug' => 'pain-dor', 'category' => 'bakery', 'city' => 'Fès', 'address' => 'Ville Nouvelle', 'initials' => 'PD', 'colors' => ['#92400E', '#FCD34D']],
        ['name' => 'Douceurs Medina', 'slug' => 'douceurs-medina', 'category' => 'pastry_shop', 'city' => 'Meknès', 'address' => 'Hamria', 'initials' => 'DM', 'colors' => ['#9D174D', '#FDA4AF']],
        ['name' => 'FitZone Maroc', 'slug' => 'fitzone-maroc', 'category' => 'gym', 'city' => 'Oujda', 'address' => 'Centre-ville', 'initials' => 'FZ', 'colors' => ['#1D4ED8', '#67E8F9']],
        ['name' => 'Para Santé', 'slug' => 'para-sante', 'category' => 'pharmacy', 'city' => 'Tétouan', 'address' => 'Avenue Mohammed V', 'initials' => 'PS', 'colors' => ['#0F766E', '#5EEAD4']],
        ['name' => 'Kitab House', 'slug' => 'kitab-house', 'category' => 'bookstore', 'city' => 'Kénitra', 'address' => 'Maamora', 'initials' => 'KH', 'colors' => ['#4338CA', '#C4B5FD']],
        ['name' => 'Riad Nour', 'slug' => 'riad-nour', 'category' => 'hotel', 'city' => 'Essaouira', 'address' => 'Médina', 'initials' => 'RN', 'colors' => ['#0E7490', '#67E8F9']],
        ['name' => 'Barber House', 'slug' => 'barber-house', 'category' => 'barbershop', 'city' => 'Safi', 'address' => 'Sidi Bouzid', 'initials' => 'BH', 'colors' => ['#1F2937', '#F87171']],
        ['name' => 'TechnoCasa', 'slug' => 'technocasa', 'category' => 'electronics', 'city' => 'El Jadida', 'address' => 'Centre-ville', 'initials' => 'TC', 'colors' => ['#1E40AF', '#60A5FA']],
        ['name' => 'Fleur de Lune', 'slug' => 'fleur-de-lune', 'category' => 'florist', 'city' => 'Nador', 'address' => 'Boulevard Hassan II', 'initials' => 'FL', 'colors' => ['#7E22CE', '#D8B4FE']],
        ['name' => 'Optique Al Amal', 'slug' => 'optique-al-amal', 'category' => 'optical', 'city' => 'Casablanca', 'address' => 'Sidi Maarouf', 'initials' => 'AA', 'colors' => ['#0369A1', '#7DD3FC']],
        ['name' => 'Oasis Spa', 'slug' => 'oasis-spa', 'category' => 'spa', 'city' => 'Marrakech', 'address' => 'Hivernage', 'initials' => 'OS', 'colors' => ['#047857', '#6EE7B7']],
        ['name' => 'Bijoux Tiziri', 'slug' => 'bijoux-tiziri', 'category' => 'jewelry', 'city' => 'Rabat', 'address' => 'Hassan', 'initials' => 'BT', 'colors' => ['#A16207', '#FDE047']],
        ['name' => 'Medina Grill', 'slug' => 'medina-grill', 'category' => 'fast_food', 'city' => 'Agadir', 'address' => 'Founty', 'initials' => 'MG', 'colors' => ['#C2410C', '#FDBA74']],
        ['name' => 'Jouets L’Enfant', 'slug' => 'jouets-enfant', 'category' => 'toy_store', 'city' => 'Tétouan', 'address' => 'Avenue des FAR', 'initials' => 'JE', 'colors' => ['#6D28D9', '#F0ABFC']],
        ['name' => 'Green Market', 'slug' => 'green-market', 'category' => 'grocery', 'city' => 'Chefchaouen', 'address' => 'Outa Hammam', 'initials' => 'GM', 'colors' => ['#166534', '#BEF264']],
        ['name' => 'Wash & Go', 'slug' => 'wash-and-go', 'category' => 'car_wash', 'city' => 'Béni Mellal', 'address' => 'Route de Marrakech', 'initials' => 'WG', 'colors' => ['#155E75', '#A5F3FC']],
        ['name' => 'Maison des Pattes', 'slug' => 'maison-des-pattes', 'category' => 'pet_store', 'city' => 'Ouarzazate', 'address' => 'Centre-ville', 'initials' => 'MP', 'colors' => ['#7C2D12', '#FDBA74']],
    ];

    private const FIRST_NAMES = ['Yasmine', 'Salma', 'Imane', 'Kawtar', 'Nour', 'Sara', 'Meryem', 'Hajar', 'Hamza', 'Youssef', 'Anas', 'Omar', 'Mehdi', 'Ayoub', 'Ilyas', 'Amine', 'Rania', 'Zineb', 'Soufiane', 'Mounir'];
    private const LAST_NAMES = ['Alaoui', 'Bennani', 'El Idrissi', 'Amrani', 'Berrada', 'Tahiri', 'Lahlou', 'Fassi', 'Chraibi', 'Mansouri', 'Ait Lahcen', 'Benjelloun', 'Kabbaj', 'Rami', 'Ouali', 'Belkadi'];
    private const CITIES = [
        'Casablanca' => [33.5731, -7.5898], 'Rabat' => [34.0209, -6.8416], 'Marrakech' => [31.6295, -7.9811],
        'Tanger' => [35.7595, -5.8340], 'Agadir' => [30.4278, -9.5981], 'Fès' => [34.0181, -5.0078],
        'Meknès' => [33.8935, -5.5473], 'Oujda' => [34.6814, -1.9086], 'Tétouan' => [35.5889, -5.3626],
        'Kénitra' => [34.2610, -6.5802], 'Essaouira' => [31.5085, -9.7595], 'Safi' => [32.2994, -9.2372],
        'El Jadida' => [33.2316, -8.5007], 'Nador' => [35.1681, -2.9335], 'Chefchaouen' => [35.1688, -5.2636],
        'Béni Mellal' => [32.3373, -6.3498], 'Ouarzazate' => [30.9335, -6.9370],
    ];

    public function run(): void
    {
        if (!app()->environment('local')) {
            throw new RuntimeException('DemoDataSeeder is restricted to the local environment.');
        }

        mt_srand(20261216);
        if (!User::query()->where('role', User::ROLE_SUPER_ADMIN)->exists()) {
            $this->call(SuperAdminSeeder::class);
        }
        $admin = User::query()->where('role', User::ROLE_SUPER_ADMIN)->orderBy('id')->firstOrFail();

        Storage::disk('public')->deleteDirectory('demo-merchants');
        Storage::disk('public')->makeDirectory('demo-merchants');

        DB::transaction(function () use ($admin): void {
            $this->clearBusinessData();
            $this->seedBusinessData($admin);
        });

        $this->command?->info('Demo data seeded: 22 merchants, 1 year of customers and activity, Morocco-wide cities, merchant logos, staff, stands, loyalty rewards, and transactions.');
    }

    private function clearBusinessData(): void
    {
        foreach ([
            'reward_redemptions',
            'referrals',
            'notification_logs',
            'otp_verifications',
            'audit_logs',
            'stand_assignments',
            'transactions',
            'loyalty_passes',
            'rewards',
            'loyalty_programs',
            'stands',
        ] as $table) {
            DB::table($table)->delete();
        }

        DB::table('users')->where('role', '<>', User::ROLE_SUPER_ADMIN)->delete();
        DB::table('users')->where('role', User::ROLE_SUPER_ADMIN)->update(['merchant_id' => null]);
        DB::table('merchants')->delete();
        DB::table('customers')->delete();
    }

    private function seedBusinessData(User $admin): void
    {
        $yearStart = now()->startOfYear();
        $now = now();
        $demoPassword = Hash::make('Demo@2026');
        $customerNumber = 0;
        $userNumber = 0;
        $standNumber = 1001;

        foreach (self::BUSINESSES as $index => $business) {
            [$lat, $lng] = self::CITIES[$business['city']];
            $merchantCreatedAt = $this->monthDate($yearStart, min($index % 12, $now->month - 1), $now);
            $status = match ($index % 11) {
                7 => 'inactive',
                10 => 'suspended',
                default => 'active',
            };
            $logoPath = 'demo-merchants/' . $business['slug'] . '.svg';
            Storage::disk('public')->put($logoPath, DemoMerchantLogoGenerator::svg($business['name'], $business['category']));

            $merchantId = DB::table('merchants')->insertGetId([
                'name' => $business['name'],
                'slug' => $business['slug'],
                'category' => $business['category'],
                'phone' => '+212520' . sprintf('%06d', $index + 1),
                'email' => 'contact@' . $business['slug'] . '.test',
                'address' => $business['address'],
                'city' => $business['city'],
                'logo_path' => $logoPath,
                'google_review_url' => null,
                'latitude' => round($lat + mt_rand(-3000, 3000) / 100000, 7),
                'longitude' => round($lng + mt_rand(-3000, 3000) / 100000, 7),
                'geofence_message' => 'Bienvenue chez ' . $business['name'],
                'status' => $status,
                'onboarded_by_user_id' => $admin->id,
                'work_start_time' => '09:00:00',
                'work_end_time' => '22:00:00',
                'created_at' => $merchantCreatedAt,
                'updated_at' => $merchantCreatedAt,
                'deleted_at' => null,
            ]);

            $userNumber++;
            $ownerId = $this->createUser(
                'Propriétaire ' . $business['name'],
                'demo-owner-' . $business['slug'] . '@onefidel.test',
                $this->phoneFor($userNumber),
                $demoPassword,
                User::ROLE_MERCHANT_OWNER,
                $merchantId,
                null,
                null,
                $merchantCreatedAt
            );
            $staffIds = [];
            $staffCount = 2 + ($index % 3 === 0 ? 1 : 0);
            for ($staffIndex = 1; $staffIndex <= $staffCount; $staffIndex++) {
                $userNumber++;
                $staffIds[] = $this->createUser(
                    ['Salma', 'Youssef', 'Imane', 'Hamza', 'Nour', 'Mehdi'][($index + $staffIndex) % 6] . ' · ' . $business['name'],
                    'demo-cashier-' . $staffIndex . '-' . $business['slug'] . '@onefidel.test',
                    $this->phoneFor($userNumber),
                    $demoPassword,
                    User::ROLE_MERCHANT_STAFF,
                    $merchantId,
                    '09:00:00',
                    '22:00:00',
                    $merchantCreatedAt
                );
            }

            $mode = $index % 3 === 0 ? 'TAMPONS' : 'POINTS';
            $programId = DB::table('loyalty_programs')->insertGetId([
                'merchant_id' => $merchantId,
                'mode' => $mode,
                'points_dh_unit' => $mode === 'POINTS' ? 10 : null,
                'points_per_unit' => $mode === 'POINTS' ? 2 + ($index % 4) : null,
                'tampons_target' => $mode === 'TAMPONS' ? 6 + ($index % 3) : null,
                'tampon_reward_label' => $mode === 'TAMPONS' ? 'Produit offert au choix' : null,
                'referral_sponsor_reward' => $mode === 'POINTS' ? 25 : 1,
                'referral_welcome_reward' => $mode === 'POINTS' ? 25 : 1,
                'is_active' => true,
                'created_at' => $merchantCreatedAt,
                'updated_at' => $merchantCreatedAt,
            ]);

            $rewards = $this->createRewards($merchantId, $mode, $merchantCreatedAt, $business['name']);
            $this->createStands($merchantId, $admin, $standNumber, $index, $now);

            $passes = [];
            for ($customerIndex = 0; $customerIndex < 48; $customerIndex++) {
                $customerNumber++;
                $customerCreatedAt = $this->monthDate($yearStart, intdiv($customerIndex, 4), $now);
                $firstName = self::FIRST_NAMES[($customerNumber + $index) % count(self::FIRST_NAMES)];
                $lastName = self::LAST_NAMES[($customerNumber * 3 + $index) % count(self::LAST_NAMES)];
                $customerId = DB::table('customers')->insertGetId([
                    'full_name' => $firstName . ' ' . $lastName,
                    'phone' => '+2126' . sprintf('%08d', $customerNumber),
                    'email' => 'client' . $customerNumber . '@demo.onefidel.test',
                    'date_of_birth' => Carbon::create(1975 + ($customerNumber % 30), 1 + ($customerNumber % 12), 1 + ($customerNumber % 27))->toDateString(),
                    'created_at' => $customerCreatedAt,
                    'updated_at' => $customerCreatedAt,
                    'deleted_at' => null,
                ]);
                $passId = DB::table('loyalty_passes')->insertGetId([
                    'merchant_id' => $merchantId,
                    'customer_id' => $customerId,
                    'loyalty_program_id' => $programId,
                    'pass_code' => 'DEMO-' . $merchantId . '-' . sprintf('%04d', $customerIndex + 1),
                    'pass_token' => Str::random(64),
                    'referral_code' => strtoupper(substr($business['slug'], 0, 5)) . '-' . Str::upper(Str::random(6)),
                    'points_balance' => 0,
                    'stamps_count' => 0,
                    'completed_cycles_count' => 0,
                    'google_wallet_object_id' => null,
                    'last_visit_at' => null,
                    'last_inactivity_notified_at' => null,
                    'status' => $customerIndex === 47 && $index % 4 === 0 ? 'suspended' : 'active',
                    'created_at' => $customerCreatedAt,
                    'updated_at' => $customerCreatedAt,
                    'deleted_at' => null,
                ]);
                $passes[] = [
                    'id' => $passId,
                    'created_at' => $customerCreatedAt,
                    'customer_index' => $customerIndex,
                ];
            }

            $this->seedTransactions($merchantId, $mode, $index, $passes, $staffIds, $rewards, $now);
        }

        for ($available = 0; $available < 6; $available++) {
            $this->insertStand($standNumber++, 'available', null, $now);
        }
        for ($inactive = 0; $inactive < 2; $inactive++) {
            $this->insertStand($standNumber++, 'inactive', null, $now);
        }
    }

    private function createUser(string $name, string $email, string $phone, string $password, string $role, int $merchantId, ?string $start, ?string $end, Carbon $createdAt): int
    {
        return DB::table('users')->insertGetId([
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'email_verified_at' => $createdAt,
            'password' => $password,
            'role' => $role,
            'merchant_id' => $merchantId,
            'is_active' => true,
            'work_start_time' => $start,
            'work_end_time' => $end,
            'onboarding_token' => null,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
            'deleted_at' => null,
        ]);
    }

    private function createRewards(int $merchantId, string $mode, Carbon $createdAt, string $merchantName): array
    {
        $definitions = $mode === 'POINTS'
            ? [
                ['title' => 'Réduction 10 DH', 'description' => 'Utilisez vos points sur votre prochain achat.', 'points_required' => 100, 'discount_dh' => 10],
                ['title' => 'Réduction 25 DH', 'description' => 'Une remise fidélité sur votre commande.', 'points_required' => 250, 'discount_dh' => 25],
                ['title' => 'Réduction 50 DH', 'description' => 'Votre fidélité récompensée.', 'points_required' => 500, 'discount_dh' => 50],
            ]
            : [
                ['title' => 'Cadeau fidélité', 'description' => 'Un produit offert chez ' . $merchantName . '.', 'points_required' => 0, 'discount_dh' => null],
            ];
        $ids = [];
        foreach ($definitions as $definition) {
            $ids[] = DB::table('rewards')->insertGetId($definition + [
                'merchant_id' => $merchantId,
                'is_active' => true,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
                'deleted_at' => null,
            ]);
        }
        return $ids;
    }

    private function createStands(int $merchantId, User $admin, int &$standNumber, int $index, Carbon $now): void
    {
        $assignCount = 1;
        for ($i = 0; $i < $assignCount; $i++) {
            $standId = $this->insertStand($standNumber++, 'assigned', $merchantId, $now);
            DB::table('stand_assignments')->insert([
                'stand_id' => $standId,
                'merchant_id' => $merchantId,
                'assigned_by' => $admin->id,
                'assigned_at' => $now->copy()->subMonths(mt_rand(1, 10)),
                'unassigned_by' => null,
                'unassigned_at' => null,
                'notes' => 'Stand de démonstration',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    private function insertStand(int $number, string $status, ?int $merchantId, Carbon $now): int
    {
        return DB::table('stands')->insertGetId([
            'stand_code' => 'OF-' . $number,
            'status' => $status,
            'assigned_merchant_id' => $merchantId,
            'assigned_at' => $merchantId ? $now->copy()->subMonths(mt_rand(1, 10)) : null,
            'created_at' => $now->copy()->subMonths(mt_rand(1, 12)),
            'updated_at' => $now,
        ]);
    }

    private function seedTransactions(int $merchantId, string $mode, int $merchantIndex, array $passes, array $staffIds, array $rewardIds, Carbon $now): void
    {
        $tamponTarget = 6 + ($merchantIndex % 3);
        $pointsPerTen = 2 + ($merchantIndex % 4);
        foreach ($passes as $passIndex => $pass) {
            $purchaseCount = mt_rand(8, 16);
            $start = Carbon::parse($pass['created_at']);
            $dates = [];
            for ($i = 0; $i < $purchaseCount; $i++) {
                $dates[] = $this->randomDate($start, $now);
            }
            if ($pass['customer_index'] % 10 === 0) {
                $dates[] = $now->copy()->subSeconds(mt_rand(120, 3600));
            }
            usort($dates, fn (Carbon $a, Carbon $b) => $a->getTimestamp() <=> $b->getTimestamp());

            $pointsBalance = 0;
            $stampsCount = 0;
            $completedCycles = 0;
            $lastVisit = null;
            foreach ($dates as $transactionIndex => $createdAt) {
                $amount = mt_rand(45, 650);
                $pointsDelta = $mode === 'POINTS' ? intdiv($amount, 10) * $pointsPerTen : 0;
                if ($mode === 'POINTS') {
                    $pointsBalance += $pointsDelta;
                } else {
                    $stampsCount++;
                }

                $purchaseId = DB::table('transactions')->insertGetId([
                    'merchant_id' => $merchantId,
                    'loyalty_pass_id' => $pass['id'],
                    'performed_by_user_id' => $staffIds[($passIndex + $transactionIndex) % count($staffIds)],
                    'type' => $mode === 'POINTS' ? 'earn_points' : 'earn_tampon',
                    'amount_dh' => $amount,
                    'points_delta' => $pointsDelta,
                    'stamps_delta' => $mode === 'TAMPONS' ? 1 : 0,
                    'points_balance_after' => $pointsBalance,
                    'stamps_count_after' => $stampsCount,
                    'idempotency_key' => 'demo-purchase-' . $pass['id'] . '-' . $transactionIndex,
                    'metadata' => json_encode(['demo' => true], JSON_THROW_ON_ERROR),
                    'created_at' => $createdAt,
                ]);
                $lastVisit = $createdAt;

                $shouldRedeem = $mode === 'POINTS'
                    ? ($pointsBalance >= 100 && mt_rand(1, 100) <= 18)
                    : $stampsCount >= $tamponTarget;
                if (!$shouldRedeem) {
                    continue;
                }

                $rewardIndex = 0;
                $pointsSpent = 0;
                $discount = null;
                $cycleNumber = null;
                if ($mode === 'POINTS') {
                    foreach (array_reverse($rewardIds) as $candidateIndex => $candidateId) {
                        $required = [100, 250, 500][$candidateIndex] ?? 100;
                        if ($pointsBalance >= $required) {
                            $rewardIndex = $candidateId;
                            $pointsSpent = $required;
                            $discount = $required / 10;
                            break;
                        }
                    }
                    if ($pointsSpent === 0) {
                        $rewardIndex = $rewardIds[0];
                        $pointsSpent = 100;
                        $discount = 10;
                    }
                    $pointsBalance -= $pointsSpent;
                } else {
                    $rewardIndex = $rewardIds[0];
                    $stampsCount -= $tamponTarget;
                    $completedCycles++;
                    $cycleNumber = $completedCycles;
                }

                $redeemedAt = $createdAt->copy()->addSeconds(30);
                $redemptionTransactionId = DB::table('transactions')->insertGetId([
                    'merchant_id' => $merchantId,
                    'loyalty_pass_id' => $pass['id'],
                    'performed_by_user_id' => $staffIds[($passIndex + $transactionIndex) % count($staffIds)],
                    'type' => $mode === 'POINTS' ? 'redeem_points' : 'redeem_tampon_free',
                    'amount_dh' => null,
                    'points_delta' => $mode === 'POINTS' ? -$pointsSpent : 0,
                    'stamps_delta' => $mode === 'TAMPONS' ? -$tamponTarget : 0,
                    'points_balance_after' => $pointsBalance,
                    'stamps_count_after' => $stampsCount,
                    'idempotency_key' => 'demo-redeem-' . $pass['id'] . '-' . $transactionIndex,
                    'metadata' => json_encode(['demo' => true], JSON_THROW_ON_ERROR),
                    'created_at' => $redeemedAt,
                ]);
                DB::table('reward_redemptions')->insert([
                    'merchant_id' => $merchantId,
                    'loyalty_pass_id' => $pass['id'],
                    'reward_id' => $rewardIndex,
                    'transaction_id' => $redemptionTransactionId,
                    'redeemed_by_user_id' => $staffIds[($passIndex + $transactionIndex) % count($staffIds)],
                    'mode' => $mode,
                    'points_spent' => $pointsSpent,
                    'discount_dh' => $discount,
                    'cycle_number' => $cycleNumber,
                    'created_at' => $redeemedAt,
                ]);
                $lastVisit = $redeemedAt;
            }

            DB::table('loyalty_passes')->where('id', $pass['id'])->update([
                'points_balance' => $pointsBalance,
                'stamps_count' => $stampsCount,
                'completed_cycles_count' => $completedCycles,
                'last_visit_at' => $lastVisit,
                'updated_at' => $now,
            ]);
        }
    }

    private function monthDate(Carbon $yearStart, int $monthOffset, Carbon $now): Carbon
    {
        $monthStart = $yearStart->copy()->addMonths($monthOffset);
        $daysInMonth = $monthStart->daysInMonth;
        if ($monthStart->year === $now->year && $monthStart->month === $now->month) {
            $daysInMonth = min($daysInMonth, $now->day);
        }
        $day = mt_rand(1, max(1, $daysInMonth));
        $date = $monthStart->copy()->day($day)->setTime(mt_rand(8, 20), mt_rand(0, 59), mt_rand(0, 59));
        return $date->greaterThan($now) ? $now->copy()->subMinutes(mt_rand(1, 10)) : $date;
    }

    private function randomDate(Carbon $start, Carbon $end): Carbon
    {
        $firstDay = $start->copy()->startOfDay();
        $lastDay = $end->copy()->startOfDay();
        $dayCount = (int) $firstDay->diffInDays($lastDay);
        $date = $firstDay->copy()->addDays(mt_rand(0, max(0, $dayCount)));
        $firstHour = $date->isSameDay($start) ? max(9, (int) $start->format('G')) : 9;
        $lastHour = $date->isSameDay($end) ? min(21, (int) $end->format('G')) : 21;
        if ($firstHour > $lastHour) {
            return $start->copy();
        }
        $hour = mt_rand($firstHour, $lastHour);
        $minute = mt_rand(0, 59);
        if ($date->isSameDay($end) && $hour === (int) $end->format('G')) {
            $minute = mt_rand(0, (int) $end->format('i'));
        }
        $result = $date->setTime($hour, $minute, mt_rand(0, 59));
        return $result->greaterThan($end) ? $end->copy() : $result;
    }

    private function phoneFor(int $number): string
    {
        return '+2126' . sprintf('%08d', 50000000 + $number);
    }

}

