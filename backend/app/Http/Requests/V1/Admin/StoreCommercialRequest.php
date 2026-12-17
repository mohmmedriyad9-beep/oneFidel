<?php

namespace App\Http\Requests\V1\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreCommercialRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'stand_ids' => ['nullable', 'array', 'max:500'],
            'stand_ids.*' => ['integer', 'distinct', 'exists:stands,id'],
            'new_stand_count' => ['nullable', 'integer', 'min:0', 'max:100'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $standIds = $this->input('stand_ids', []);
            $existingCount = is_array($standIds) ? count($standIds) : 0;
            if ($existingCount + (int) $this->input('new_stand_count', 0) < 1) {
                $validator->errors()->add('stand_ids', 'Attribuez au moins un stand au commercial.');
            }
        });
    }
}
