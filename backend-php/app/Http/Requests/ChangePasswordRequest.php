<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** POST /v1/auth/change-password. Тексты ошибок как в Node. */
class ChangePasswordRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'currentPassword' => ['required', 'string'],
            'newPassword' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return ['*.required' => 'Заполните все поля', '*.string' => 'Заполните все поля'];
    }
}
