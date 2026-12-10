<?php

namespace App\Http\Requests\V1\Merchant;

use Illuminate\Foundation\Http\FormRequest;

class UpdateLoyaltyProgramRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'points_dh_unit' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:10000'],
            'points_per_unit' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:1000'],
            'points_per_dh' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            'tampons_target' => ['sometimes', 'nullable', 'integer', 'min:5', 'max:10'],
            'tampon_reward_label' => ['sometimes', 'nullable', 'string', 'max:150'],
            'referral_sponsor_reward' => ['sometimes', 'integer', 'min:0', 'max:10000'],
            'referral_welcome_reward' => ['sometimes', 'integer', 'min:0', 'max:10000'],
        ];
    }
}
