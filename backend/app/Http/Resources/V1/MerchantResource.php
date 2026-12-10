<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MerchantResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'category' => $this->category,
            'phone' => $this->phone,
            'email' => $this->email,
            'address' => $this->address,
            'city' => $this->city,
            'logo_url' => $this->logo_path ? asset('storage/' . $this->logo_path) : null,
            'google_review_url' => $this->google_review_url,
            'status' => $this->status,
            'created_at' => $this->created_at?->toISOString(),
            'owner' => $this->whenLoaded('owner', function () use ($frontendUrl) {
                if (!$this->owner) {
                    return null;
                }

                return [
                    'id' => $this->owner->id,
                    'name' => $this->owner->name,
                    'email' => $this->owner->email,
                    'phone' => $this->owner->phone,
                    'onboarding_pending' => $this->owner->onboarding_token !== null,
                    'activation_url' => $this->owner->onboarding_token
                        ? "{$frontendUrl}/activate/{$this->owner->onboarding_token}"
                        : null,
                ];
            }),
            'loyalty_program' => $this->whenLoaded('loyaltyProgram', function () {
                if (!$this->loyaltyProgram) {
                    return null;
                }

                return [
                    'id' => $this->loyaltyProgram->id,
                    'mode' => $this->loyaltyProgram->mode,
                    'points_dh_unit' => $this->loyaltyProgram->points_dh_unit,
                    'points_per_unit' => $this->loyaltyProgram->points_per_unit,
                    'points_per_dh' => $this->loyaltyProgram->points_per_dh ?? 10,
                    'tampons_target' => $this->loyaltyProgram->tampons_target,
                    'tampon_reward_label' => $this->loyaltyProgram->tampon_reward_label,
                    'referral_sponsor_reward' => $this->loyaltyProgram->referral_sponsor_reward,
                    'referral_welcome_reward' => $this->loyaltyProgram->referral_welcome_reward,
                    'is_active' => $this->loyaltyProgram->is_active,
                ];
            }),
            'stands' => StandResource::collection($this->whenLoaded('stands')),
        ];
    }
}
