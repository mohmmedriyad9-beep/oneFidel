<?php

namespace App\Http\Requests\V1\Admin;

use App\Models\LoyaltyProgram;
use App\Models\Merchant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMerchantRequest extends FormRequest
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
        return [
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'google_review_url' => ['nullable', 'url', 'max:500'],
            'logo' => ['nullable', 'image', 'max:2048'],

            'owner_name' => ['required', 'string', 'max:150'],
            'owner_email' => ['nullable', 'email', 'max:150', 'unique:users,email'],
            'owner_password' => ['nullable', 'string', 'min:8', 'max:100'],

            'mode' => ['required', Rule::in([LoyaltyProgram::MODE_POINTS, LoyaltyProgram::MODE_TAMPONS])],
            'points_dh_unit' => ['required_if:mode,POINTS', 'nullable', 'integer', 'min:1', 'max:10000'],
            'points_per_unit' => ['required_if:mode,POINTS', 'nullable', 'integer', 'min:1', 'max:1000'],
            'tampons_target' => ['required_if:mode,TAMPONS', 'nullable', 'integer', 'min:5', 'max:10'],
            'tampon_reward_label' => ['nullable', 'string', 'max:150'],
            'referral_sponsor_reward' => ['nullable', 'integer', 'min:0', 'max:10000'],
            'referral_welcome_reward' => ['nullable', 'integer', 'min:0', 'max:10000'],

            'stand_action' => ['required', Rule::in(['existing', 'new'])],
            'stand_id' => ['required_if:stand_action,existing', 'nullable', 'integer', 'exists:stands,id'],
        ];
    }
}
