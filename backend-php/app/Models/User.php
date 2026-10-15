<?php

namespace App\Models;

use Database\Factories\UserFactory;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * Пользователь (таблица users, как model User в Prisma).
 * Аутентификация — JWT (App\Http\Middleware\JwtAuthenticate), сессий и remember-токенов нет.
 * В таблице только created_at, updated_at нет (как в Prisma).
 */
// Массово присваиваются только поля профиля. Роль, email, пароль и 2FA меняются явно
// в сервисах (forceFill), чтобы `fill($request->all())` не мог сделать студента админом.
#[Fillable(['full_name', 'nick', 'theme', 'city', 'widgets'])]
#[Hidden(['password_hash', 'totp_secret'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasUuids;

    public const UPDATED_AT = null;

    /** Колонка created_at — DATETIME(3): миллисекунды сохраняются, как у Prisma. */
    protected $dateFormat = 'Y-m-d H:i:s.v';

    public const ROLES = ['STUDENT', 'TEACHER', 'ADMIN'];

    protected $attributes = [
        'role' => 'STUDENT',
        'is_2fa_enabled' => false,
        'theme' => 'auto',
        'city' => 'Москва',
    ];

    protected function casts(): array
    {
        return [
            'is_2fa_enabled' => 'boolean',
            // TOTP-секрет хранится зашифрованным ключом приложения (R8 в docs/PHP_DESIGN.md).
            'totp_secret' => 'encrypted',
            'widgets' => 'array',
            'created_at' => 'datetime',
        ];
    }

    /** Пароль хранится в колонке password_hash (как в Node), а не в стандартной `password`. */
    public function getAuthPassword(): string
    {
        return (string) $this->password_hash;
    }

    protected function serializeDate(DateTimeInterface $date): string
    {
        return ApiDate::format($date);
    }
}
