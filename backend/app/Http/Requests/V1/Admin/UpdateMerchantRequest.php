<?php

namespace App\Http\Requests\V1\Admin;

use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMerchantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('google_review_url')) {
            $this->merge([
                'google_review_url' => Merchant::normalizeUrl($this->input('google_review_url')),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Merchant|null $merchant */
        $merchant = $this->route('merchant');
        $ownerId = $merchant?->owner?->id;

        return [
            'name' => ['sometimes', 'string', 'max:150'],
            'category' => ['sometimes', 'string', 'max:50'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'email' => ['sometimes', 'nullable', 'email', 'max:150'],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'google_review_url' => ['sometimes', 'nullable', 'url', 'max:500'],
            'logo' => ['sometimes', 'nullable', 'image', 'max:2048'],
            'latitude' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'geofence_message' => ['sometimes', 'nullable', 'string', 'max:255'],
            'status' => ['sometimes', Rule::in([
                Merchant::STATUS_ACTIVE,
                Merchant::STATUS_INACTIVE,
                Merchant::STATUS_SUSPENDED,
            ])],

            'owner_name' => ['sometimes', 'string', 'max:150'],
            'owner_phone' => ['sometimes', 'string', 'max:30', Rule::unique('users', 'phone')->ignore($ownerId)],
            'owner_password' => ['sometimes', 'nullable', 'string', 'min:8', 'max:100'],

            'mode' => ['sometimes', Rule::in([LoyaltyProgram::MODE_POINTS, LoyaltyProgram::MODE_TAMPONS])],
            'points_dh_unit' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:10000'],
            'points_per_unit' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:1000'],
            'tampons_target' => ['sometimes', 'nullable', 'integer', 'min:5', 'max:10'],
            'tampon_reward_label' => ['sometimes', 'nullable', 'string', 'max:150'],
            'referral_sponsor_reward' => ['sometimes', 'integer', 'min:0', 'max:10000'],
            'referral_welcome_reward' => ['sometimes', 'integer', 'min:0', 'max:10000'],
        ];
    }
}
