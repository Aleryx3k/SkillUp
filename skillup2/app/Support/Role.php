<?php

namespace App\Support;

/**
 * Роли пользователей: константы вместо магических строк.
 * Используются в контроллерах, middleware, сервисах и WebSocket-хабе.
 */
final class Role
{
    public const STUDENT = 'STUDENT';
    public const TEACHER = 'TEACHER';
    public const ADMIN = 'ADMIN';

    /** Все допустимые роли (совпадает с прежним User::ROLES). */
    public const ALL = [self::STUDENT, self::TEACHER, self::ADMIN];
}
