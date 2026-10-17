<?php

namespace App\Support;

/**
 * Пароли: bcrypt со стоимостью 10, как bcryptjs в Node. Хэши Node ($2a$) проверяются password_verify.
 */
final class Passwords
{
    public const MIN_LENGTH = 6;

    /** Настоящий bcrypt-хэш той же стоимости для несуществующего пользователя: время ответа не выдаёт, есть ли такой email. */
    private static ?string $dummyHash = null;

    public static function hash(string $password): string
    {
        return password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);
    }

    public static function verify(string $password, ?string $hash): bool
    {
        if ($hash === null || $hash === '') {
            password_verify($password, self::$dummyHash ??= self::hash(bin2hex(random_bytes(16))));

            return false;
        }

        return password_verify($password, $hash);
    }

    /** Длина как у String.length в JS (в единицах UTF-16): правило «не короче 6» совпадает с Node. */
    public static function length(string $password): int
    {
        return intdiv(strlen(mb_convert_encoding($password, 'UTF-16LE', 'UTF-8')), 2);
    }
}
