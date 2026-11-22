<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** POST /v1/auth/change-password. Тексты ошибок как в Node. */
class ChangePasswordRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'currentPassword' => ['present', 'string', 'min:1', 'max:1000'],
            'newPassword' => ['present', 'string', 'min:1', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return ['*.required' => 'Заполните все поля', '*.max' => 'Слишком длинное значение', '*.present' => 'Заполните все поля', '*.min' => 'Заполните все поля', '*.string' => 'Заполните все поля'];
    }
}
