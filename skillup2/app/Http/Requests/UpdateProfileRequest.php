<?php

namespace App\Http\Requests;

use App\Http\Controllers\Api\AuthController;
use App\Support\Text;
use Illuminate\Foundation\Http\FormRequest;

/**
 * PUT/PATCH /v1/auth/me: проверка ФИО (тексты ошибок как в AuthController, код 400).
 * Поле «О себе» зависит от роли (403 для студента) и проверяется в контроллере после этой валидации.
 */
class UpdateProfileRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'fullName' => [
                'bail',
                function ($attribute, $value, $fail) {
                    if (! is_string($value) || Text::trim($value) === '') {
                        $fail('Укажите ФИО');

                        return;
                    }
                    if (mb_strlen($value) > AuthController::MAX_LENGTH) {
                        $fail('ФИО слишком длинное');

                        return;
                    }
                    if ($error = AuthController::nameError(Text::trim($value))) {
                        $fail($error);
                    }
                },
            ],
        ];
    }
}
