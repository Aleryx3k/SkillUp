<?php

namespace App\Support;

/**
 * Пароли: bcrypt со стоимостью 10, как bcryptjs в Node. Хэши Node ($2a$) проверяются password_verify.
 */
final class Passwords
{
    public const MIN_LENGTH = 6;

    /**
     * Готовый bcrypt-хэш той же стоимости для несуществующего пользователя: вход с неизвестным email
     * делает ровно одну проверку, как и с известным, и время ответа не выдаёт, есть ли такой email.
     */
    private const DUMMY_HASH = '$2y$10$9Fyqe6R8MvvJlxsLqGdlnu7UGZ65LjL7v3kdjo/WOmPbS2vX/8PsS';

    public static function hash(string $password): string
    {
        return password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);
    }

    public static function verify(string $password, ?string $hash): bool
    {
        if ($hash === null || $hash === '') {
            password_verify($password, self::DUMMY_HASH);

            return false;
        }

        // password_verify обрезает пароль по NUL; bcryptjs в Node такой пароль не принял бы.
        return ! self::hasNul($password) && password_verify($password, $hash);
    }

    /** NUL ломает password_hash (ValueError), поэтому такой пароль отклоняется до хэширования. */
    public static function hasNul(string $password): bool
    {
        return strpos($password, "\0") !== false;
    }

    /** Длина как у String.length в JS (в единицах UTF-16): правило «не короче 6» совпадает с Node. */
    public static function length(string $password): int
    {
        return intdiv(strlen(mb_convert_encoding($password, 'UTF-16LE', 'UTF-8')), 2);
    }
}
