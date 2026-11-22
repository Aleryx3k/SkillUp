<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** POST /v1/admin/users. Тексты ошибок как в Node (backend/src/routes/admin.ts). */
class AdminCreateUserRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'max:255'],
            'password' => ['present', 'string', 'min:1', 'max:1000'],
            'fullName' => ['required', 'string', 'max:255'],
            'role' => ['nullable'],
        ];
    }

    public function messages(): array
    {
        return ['*.required' => 'Заполните email, пароль и ФИО', '*.max' => 'Слишком длинное значение', '*.present' => 'Заполните email, пароль и ФИО', '*.min' => 'Заполните email, пароль и ФИО', '*.string' => 'Заполните email, пароль и ФИО'];
    }
}
