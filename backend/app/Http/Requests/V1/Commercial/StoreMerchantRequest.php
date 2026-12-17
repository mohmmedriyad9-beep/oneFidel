<?php

namespace App\Http\Requests\V1\Commercial;

use App\Models\LoyaltyProgram;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMerchantRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:50'],
            'city' => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'owner_name' => ['required', 'string', 'max:150'],
            'stand_id' => ['required', 'integer', 'exists:stands,id'],
            'mode' => ['required', Rule::in([LoyaltyProgram::MODE_POINTS, LoyaltyProgram::MODE_TAMPONS])],
            'points_dh_unit' => ['required_if:mode,POINTS', 'nullable', 'integer', 'min:1', 'max:10000'],
            'points_per_unit' => ['required_if:mode,POINTS', 'nullable', 'integer', 'min:1', 'max:1000'],
            'tampons_target' => ['required_if:mode,TAMPONS', 'nullable', 'integer', 'min:5', 'max:10'],
            'tampon_reward_label' => ['nullable', 'string', 'max:150'],
        ];
    }
}
