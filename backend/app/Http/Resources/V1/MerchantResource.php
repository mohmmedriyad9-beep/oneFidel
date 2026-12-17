<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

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
            'onboarded_by' => $this->whenLoaded('onboardedBy', fn () => $this->onboardedBy ? [
                'id' => $this->onboardedBy->id, 'name' => $this->onboardedBy->name, 'role' => $this->onboardedBy->role,
            ] : null),
            'created_at' => $this->created_at?->toISOString(),
            'staff_count' => $this->when(isset($this->staff_count), (int) $this->staff_count),
            'customers_count' => $this->when(isset($this->customers_count), (int) $this->customers_count),
            'active_customers_count' => $this->when(isset($this->active_customers_count), (int) $this->active_customers_count),
            'transactions_count' => $this->when(isset($this->transactions_count), (int) $this->transactions_count),
            'stands_count' => $this->when(isset($this->stands_count), (int) $this->stands_count),
            'last_activity_at' => $this->when(
                isset($this->transactions_max_created_at),
                $this->transactions_max_created_at
                    ? Carbon::parse($this->transactions_max_created_at)->toISOString()
                    : null
            ),
            'staff' => $this->whenLoaded('staff', function () {
                return $this->staff->map(fn ($staff) => [
                    'id' => $staff->id,
                    'name' => $staff->name,
                    'is_active' => (bool) $staff->is_active,
                    'onboarding_pending' => $staff->onboarding_token !== null,
                    'work_start_time' => $staff->work_start_time
                        ? substr((string) $staff->work_start_time, 0, 5)
                        : null,
                    'work_end_time' => $staff->work_end_time
                        ? substr((string) $staff->work_end_time, 0, 5)
                        : null,
                ]);
            }),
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
                    'onboarding_expires_at' => $this->owner->onboarding_expires_at?->toISOString(),
                    'activation_expired' => $this->owner->onboarding_expires_at && $this->owner->onboarding_expires_at->isPast(),
                    'activation_url' => $this->owner->onboarding_token
                        && (!$this->owner->onboarding_expires_at || $this->owner->onboarding_expires_at->isFuture())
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
