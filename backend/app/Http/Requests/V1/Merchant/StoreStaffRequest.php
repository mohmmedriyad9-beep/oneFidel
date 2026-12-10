<?php

namespace App\Http\Requests\V1\Merchant;

use Illuminate\Foundation\Http\FormRequest;

class StoreStaffRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:150'],
            'work_start_time' => ['nullable', 'date_format:H:i', 'required_with:work_end_time'],
            'work_end_time' => ['nullable', 'date_format:H:i', 'required_with:work_start_time'],
        ];
    }
}
