<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** POST /v1/auth/register. Тексты ошибок как в Node. */
class RegisterRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
            'fullName' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return ['*.required' => 'Заполните все поля', '*.string' => 'Заполните все поля'];
    }
}
