<?php

namespace App\Http\Requests\V1\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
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
            'identifier' => ['nullable', 'string', 'max:150', 'required_without:email'],
            'email' => ['nullable', 'string', 'max:150', 'required_without:identifier'],
            'password' => ['required', 'string'],
        ];
    }
}
