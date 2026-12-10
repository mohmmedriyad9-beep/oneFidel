<?php

namespace App\Http\Requests\V1\Merchant;

use Illuminate\Foundation\Http\FormRequest;

class ScanCreditRequest extends FormRequest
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
            'amount_dh' => ['nullable', 'numeric', 'min:0.01', 'max:1000000'],
            'points_to_use' => ['sometimes', 'integer', 'min:0', 'max:1000000'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ];
    }
}
