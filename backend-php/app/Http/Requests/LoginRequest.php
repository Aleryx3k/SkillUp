<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** POST /v1/auth/login. В Node без полей запрос зависал; здесь — понятный 400. */
class LoginRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return ['*.required' => 'Заполните все поля', '*.string' => 'Заполните все поля'];
    }
}
