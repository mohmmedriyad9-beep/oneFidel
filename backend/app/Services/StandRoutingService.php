<?php

namespace App\Services;

use App\Models\LoyaltyPass;
use App\Models\Stand;

class StandRoutingService
{
    /**
     * Resolve a physical stand QR code to an active merchant or neutral fallback.
     *
     * @return array<string, mixed>
     */
    public function resolveStand(string $standCode, ?string $passToken = null): array
    {
        $stand = Stand::with('assignedMerchant.loyaltyProgram')
            ->where('stand_code', $standCode)
            ->first();

        if (
            !$stand
            || $stand->status !== Stand::STATUS_ASSIGNED
            || !$stand->assignedMerchant
            || !$stand->assignedMerchant->isActive()
            || !$stand->assignedMerchant->loyaltyProgram
            || !$stand->assignedMerchant->loyaltyProgram->is_active
        ) {
            return [
                'resolved' => false,
                'reason' => 'stand_unavailable',
                'stand_code' => $standCode,
            ];
        }

        $merchant = $stand->assignedMerchant;
        $program = $merchant->loyaltyProgram;

        $returningPass = null;
        if ($passToken) {
            $returningPass = LoyaltyPass::where('merchant_id', $merchant->id)
                ->where('pass_token', $passToken)
                ->where('status', LoyaltyPass::STATUS_ACTIVE)
                ->first();
        }

        return [
            'resolved' => true,
            'stand_code' => $stand->stand_code,
            'returning_customer' => $returningPass !== null,
            'pass_token' => $returningPass?->pass_token,
            'merchant' => [
                'id' => $merchant->id,
                'name' => $merchant->name,
                'slug' => $merchant->slug,
                'category' => $merchant->category,
                'city' => $merchant->city,
                'logo_path' => $merchant->logo_path,
                'google_review_url' => $merchant->google_review_url,
            ],
            'loyalty_program' => [
                'mode' => $program->mode,
                'points_dh_unit' => $program->points_dh_unit,
                'points_per_unit' => $program->points_per_unit,
                'points_per_dh' => $program->points_per_dh ?? 10,
                'tampons_target' => $program->tampons_target,
                'tampon_reward_label' => $program->tampon_reward_label,
                'referral_sponsor_reward' => $program->referral_sponsor_reward,
                'referral_welcome_reward' => $program->referral_welcome_reward,
            ],
        ];
    }
}
