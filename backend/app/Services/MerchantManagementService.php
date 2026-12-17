<?php

namespace App\Services;

use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use App\Models\Stand;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MerchantManagementService
{
    public function __construct(
        private readonly StandManagementService $standService,
        private readonly AuditService $auditService
    ) {}

    /**
     * Done-For-You onboarding: create merchant, owner user, loyalty program, and optional stand assignment.
     *
     * @param  array<string, mixed>  $data
     */
    public function createMerchant(array $data, User $actor, ?string $ipAddress = null, ?UploadedFile $logo = null): Merchant
    {
        return DB::transaction(function () use ($data, $actor, $ipAddress, $logo) {
            $logoPath = $logo ? $logo->store('logos', 'public') : null;

            $hasDirectCredentials = !empty($data['owner_email']) && !empty($data['owner_password']);

            $merchant = Merchant::create([
                'name' => $data['name'],
                'slug' => $this->generateUniqueSlug($data['name']),
                'category' => $data['category'],
                'phone' => $data['phone'] ?? null,
                'email' => $data['email'] ?? null,
                'address' => $data['address'] ?? null,
                'city' => $data['city'] ?? null,
                'logo_path' => $logoPath,
                'google_review_url' => $data['google_review_url'] ?? null,
                'status' => $hasDirectCredentials ? Merchant::STATUS_ACTIVE : Merchant::STATUS_PENDING_ACTIVATION,
                'onboarded_by_user_id' => $actor->id,
            ]);


            User::create([
                'name' => $data['owner_name'],
                'email' => $data['owner_email'] ?? null,
                'password' => !empty($data['owner_password']) ? Hash::make($data['owner_password']) : null,
                'role' => User::ROLE_MERCHANT_OWNER,
                'merchant_id' => $merchant->id,
                'is_active' => true,
                'onboarding_token' => $hasDirectCredentials ? null : Str::random(64),
            ]);

            $mode = $data['mode'];
            LoyaltyProgram::create([
                'merchant_id' => $merchant->id,
                'mode' => $mode,
                'points_dh_unit' => $mode === LoyaltyProgram::MODE_POINTS ? (int) $data['points_dh_unit'] : null,
                'points_per_unit' => $mode === LoyaltyProgram::MODE_POINTS ? (int) $data['points_per_unit'] : null,
                'tampons_target' => $mode === LoyaltyProgram::MODE_TAMPONS ? (int) $data['tampons_target'] : null,
                'tampon_reward_label' => $mode === LoyaltyProgram::MODE_TAMPONS ? ($data['tampon_reward_label'] ?? null) : null,
                'referral_sponsor_reward' => (int) ($data['referral_sponsor_reward'] ?? 0),
                'referral_welcome_reward' => (int) ($data['referral_welcome_reward'] ?? 0),
                'is_active' => true,
            ]);

            if ($data['stand_action'] === 'existing') {
                $stand = Stand::findOrFail($data['stand_id']);
                $this->standService->assignToMerchant(
                    stand: $stand,
                    merchant: $merchant,
                    actor: $actor,
                    notes: 'Attribution initiale lors de la création',
                    ipAddress: $ipAddress
                );
            } else {
                $this->standService->createNewForMerchant(
                    merchant: $merchant,
                    actor: $actor,
                    ipAddress: $ipAddress
                );
            }

            $this->auditService->log(
                actor: $actor,
                action: 'merchant.created',
                entity: $merchant,
                newValues: [
                    'name' => $merchant->name,
                    'category' => $merchant->category,
                    'mode' => $mode,
                ],
                merchantId: $merchant->id,
                ipAddress: $ipAddress
            );

            return $merchant->load(['loyaltyProgram', 'stands', 'owner']);
        });
    }

    /**
     * Update merchant profile/status. Disabling a merchant automatically releases its stands.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateMerchant(Merchant $merchant, array $data, User $actor, ?string $ipAddress = null, ?UploadedFile $logo = null): Merchant
    {
        $oldLogoPath = $merchant->logo_path;
        $newLogoPath = $logo?->store('logos', 'public');

        try {
            $updated = DB::transaction(function () use ($merchant, $data, $actor, $ipAddress, $newLogoPath) {
                $oldValues = $merchant->only(['name', 'category', 'status', 'city']);
                $wasActive = $merchant->isActive();

                $merchantFields = array_intersect_key($data, array_flip([
                    'name', 'category', 'phone', 'email', 'address', 'city',
                    'google_review_url', 'latitude', 'longitude', 'geofence_message', 'status',
                ]));

                if ($newLogoPath) {
                    $merchantFields['logo_path'] = $newLogoPath;
                }

                if (!empty($merchantFields)) {
                    $merchant->update($merchantFields);
                }

                if ($wasActive && !$merchant->isActive()) {
                    $this->releaseMerchantStands(
                        merchant: $merchant,
                        actor: $actor,
                        reason: 'Libération automatique suite à la désactivation du commerçant',
                        ipAddress: $ipAddress
                    );
                    $merchant->users()->update(['is_active' => false]);
                } elseif (!$wasActive && $merchant->isActive()) {
                    $merchant->users()->where('role', User::ROLE_MERCHANT_OWNER)->update(['is_active' => true]);
                }

                $owner = $merchant->owner;
                if ($owner) {
                    $ownerUpdates = [];
                    if (array_key_exists('owner_name', $data)) {
                        $ownerUpdates['name'] = $data['owner_name'];
                    }
                    if (array_key_exists('owner_phone', $data)) {
                        $ownerUpdates['phone'] = $data['owner_phone'];
                    }
                    if (!empty($data['owner_password'])) {
                        $ownerUpdates['password'] = Hash::make($data['owner_password']);
                    }
                    if (!empty($ownerUpdates)) {
                        $owner->update($ownerUpdates);
                    }
                }

                $program = $merchant->loyaltyProgram;
                if ($program) {
                    $programFields = array_intersect_key($data, array_flip([
                        'mode', 'points_dh_unit', 'points_per_unit',
                        'tampons_target', 'tampon_reward_label',
                        'referral_sponsor_reward', 'referral_welcome_reward',
                    ]));
                    if (!empty($programFields)) {
                        $program->update($programFields);
                    }
                }

                $this->auditService->log(
                    actor: $actor,
                    action: 'merchant.updated',
                    entity: $merchant,
                    oldValues: $oldValues,
                    newValues: $merchant->only(['name', 'category', 'status', 'city']),
                    merchantId: $merchant->id,
                    ipAddress: $ipAddress
                );

                return $merchant->fresh(['loyaltyProgram', 'stands', 'owner']);
            });
        } catch (\Throwable $exception) {
            if ($newLogoPath) {
                Storage::disk('public')->delete($newLogoPath);
            }

            throw $exception;
        }

        if ($newLogoPath && $oldLogoPath && !Merchant::where('logo_path', $oldLogoPath)->exists()) {
            Storage::disk('public')->delete($oldLogoPath);
        }

        return $updated;
    }
    /**
     * Soft-delete a merchant safely: release all stands and deactivate its users.
     */
    public function deleteMerchant(Merchant $merchant, User $actor, ?string $ipAddress = null): void
    {
        DB::transaction(function () use ($merchant, $actor, $ipAddress) {
            $this->releaseMerchantStands(
                merchant: $merchant,
                actor: $actor,
                reason: 'Libération automatique suite à la suppression du commerçant',
                ipAddress: $ipAddress
            );

            $merchant->users()->update(['is_active' => false]);
            $merchant->update(['status' => Merchant::STATUS_INACTIVE]);
            $merchant->delete();

            $this->auditService->log(
                actor: $actor,
                action: 'merchant.deleted',
                entity: $merchant,
                oldValues: ['status' => $merchant->status, 'name' => $merchant->name],
                merchantId: $merchant->id,
                ipAddress: $ipAddress
            );
        });
    }

    private function releaseMerchantStands(Merchant $merchant, User $actor, string $reason, ?string $ipAddress): void
    {
        foreach ($merchant->stands()->get() as $stand) {
            $this->standService->unassign(
                stand: $stand,
                actor: $actor,
                notes: $reason,
                ipAddress: $ipAddress
            );
        }
    }

    private function generateUniqueSlug(string $name): string
    {
        $baseSlug = Str::slug($name);
        $slug = $baseSlug;
        $counter = 1;

        while (Merchant::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
