<?php

namespace App\Http\Requests\V1\Merchant;

use App\Models\Merchant;
use Illuminate\Foundation\Http\FormRequest;

class UpdateMerchantSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('google_review_url')) {
            $this->merge([
                'google_review_url' => Merchant::normalizeUrl($this->input('google_review_url')),
            ]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:50'],
            'city' => ['nullable', 'string', 'max:100'],
            'owner_name' => ['required', 'string', 'max:150'],
            'google_review_url' => ['nullable', 'url', 'max:500'],
            'logo' => ['sometimes', 'nullable', 'image', 'max:2048'],
        ];
    }
}
