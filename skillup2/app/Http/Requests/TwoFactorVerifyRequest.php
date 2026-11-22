<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * POST /v1/auth/2fa/verify-login: допускает отсутствие pendingToken, чтобы контроллер вернул 403 («Сессия 2FA истекла»),
 * но ограничивает длину строковых полей от переполнения.
 */
class TwoFactorVerifyRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'pendingToken' => ['nullable', 'string', 'max:4096'],
            'code' => ['nullable', 'max:32'],
        ];
    }

    public function messages(): array
    {
        return [
            'pendingToken.string' => 'Сессия 2FA истекла',
            '*.max' => 'Слишком длинное значение',
        ];
    }
}
