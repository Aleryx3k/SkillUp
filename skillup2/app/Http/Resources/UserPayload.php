<?php

namespace App\Http\Resources;

use App\Models\ApiDate;
use App\Models\User;

/**
 * Формы ответа о пользователе — ровно те поля, что отдавал Node (backend/src/routes/auth.ts, admin.ts).
 * Хэш пароля и секрет 2FA не отдаются никогда.
 */
final class UserPayload
{
    /** В ответах входа и регистрации: {id, email, fullName, role, is2faEnabled}. */
    public static function session(User $user): array
    {
        return [
            'id' => $user->id,
            'email' => $user->email,
            'fullName' => $user->full_name,
            'role' => $user->role,
            'is2faEnabled' => (bool) $user->is_2fa_enabled,
        ];
    }

    /** GET/PATCH /auth/me и админка: то же плюс createdAt и ссылка на аватар (ПР №16). */
    public static function profile(User $user): array
    {
        return self::session($user) + [
            'createdAt' => ApiDate::format($user->created_at),
            'avatarUrl' => $user->avatar_url,
        ];
    }

    /** Собственный профиль (GET/PATCH /auth/me): то же плюс «О себе» для страницы преподавателя (ТЗ FR-31). */
    public static function mine(User $user): array
    {
        return self::profile($user) + ['bio' => $user->bio];
    }
}
