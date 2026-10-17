<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** POST /v1/admin/users. Тексты ошибок как в Node (backend/src/routes/admin.ts). */
class AdminCreateUserRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
            'fullName' => ['required', 'string'],
            'role' => ['nullable'],
        ];
    }

    public function messages(): array
    {
        return ['*.required' => 'Заполните email, пароль и ФИО', '*.string' => 'Заполните email, пароль и ФИО'];
    }
}
