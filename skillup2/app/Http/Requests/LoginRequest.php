<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** POST /v1/auth/login. В Node без полей запрос зависал; здесь — понятный 400. */
class LoginRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'max:255'],
            'password' => ['present', 'string', 'min:1', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return ['*.required' => 'Заполните все поля', '*.max' => 'Слишком длинное значение', '*.present' => 'Заполните все поля', '*.min' => 'Заполните все поля', '*.string' => 'Заполните все поля'];
    }
}
