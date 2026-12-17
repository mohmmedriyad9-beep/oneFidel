<?php

namespace App\Services;

use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use App\Models\Stand;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CommercialOnboardingService
{
    public function __construct(
        private readonly StandManagementService $standService,
        private readonly AuditService $auditService,
    ) {}

    /** @param array<string, mixed> $data */
    public function createMerchant(array $data, User $commercial, ?string $ipAddress = null): Merchant
    {
        return DB::transaction(function () use ($data, $commercial, $ipAddress) {
            $stand = Stand::whereKey($data['stand_id'])->lockForUpdate()->firstOrFail();
            if (!$stand->isAvailable() || (int) $stand->allocated_to_user_id !== (int) $commercial->id) {
                throw ValidationException::withMessages([
                    'stand_id' => ['Ce stand n’est pas dans vos stands disponibles. Choisissez un stand qui vous est attribué.'],
                ]);
            }

            $merchant = Merchant::create([
                'name' => $data['name'],
                'slug' => $this->generateUniqueSlug($data['name']),
                'category' => $data['category'],
                'phone' => $data['phone'] ?? null,
                'city' => $data['city'],
                'status' => Merchant::STATUS_PENDING_ACTIVATION,
                'onboarded_by_user_id' => $commercial->id,
            ]);

            $owner = User::create([
                'name' => $data['owner_name'],
                'role' => User::ROLE_MERCHANT_OWNER,
                'merchant_id' => $merchant->id,
                'is_active' => true,
                'onboarding_token' => Str::random(64),
                'onboarding_expires_at' => now()->addDays(7),
            ]);

            $mode = $data['mode'];
            LoyaltyProgram::create([
                'merchant_id' => $merchant->id,
                'mode' => $mode,
                'points_dh_unit' => $mode === LoyaltyProgram::MODE_POINTS ? (int) $data['points_dh_unit'] : null,
                'points_per_unit' => $mode === LoyaltyProgram::MODE_POINTS ? (int) $data['points_per_unit'] : null,
                'tampons_target' => $mode === LoyaltyProgram::MODE_TAMPONS ? (int) $data['tampons_target'] : null,
                'tampon_reward_label' => $mode === LoyaltyProgram::MODE_TAMPONS ? ($data['tampon_reward_label'] ?? 'Offert (Gratuit)') : null,
                'referral_sponsor_reward' => 0,
                'referral_welcome_reward' => 0,
                'is_active' => true,
            ]);

            $this->standService->assignToMerchant(
                stand: $stand,
                merchant: $merchant,
                actor: $commercial,
                notes: 'Attribution à la création du commerçant par un commercial',
                ipAddress: $ipAddress,
            );

            $this->auditService->log(
                actor: $commercial,
                action: 'merchant.created_by_commercial',
                entity: $merchant,
                newValues: ['name' => $merchant->name, 'stand_code' => $stand->stand_code, 'status' => $merchant->status],
                merchantId: $merchant->id,
                ipAddress: $ipAddress,
            );

            return $merchant->load(['loyaltyProgram', 'stands', 'owner', 'onboardedBy']);
        });
    }

    private function generateUniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'commerce';
        $slug = $base;
        $suffix = 1;
        while (Merchant::withTrashed()->where('slug', $slug)->exists()) {
            $slug = $base . '-' . $suffix++;
        }
        return $slug;
    }
}
