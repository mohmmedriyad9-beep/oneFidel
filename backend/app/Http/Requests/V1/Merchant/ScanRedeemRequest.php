<?php

namespace App\Http\Requests\V1\Merchant;

use Illuminate\Foundation\Http\FormRequest;

class ScanRedeemRequest extends FormRequest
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
            'pass_code' => ['required', 'string', 'max:40'],
            'reward_id' => ['nullable', 'integer', 'exists:rewards,id'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ];
    }
}
