<?php

namespace App\Support;

/**
 * JWT с подписью HS256 — единственный алгоритм проекта. Своя небольшая реализация вместо firebase/php-jwt:
 * для PHP 7.4 у этой библиотеки есть только dev-ветка, а нужен один алгоритм.
 *
 * Строгость как у php-jwt с закреплённым алгоритмом: заголовок обязан называть именно HS256 (токены «none», RS256 и
 * любые другие отвергаются), подпись сравнивается за постоянное время, срок (exp), «не раньше» (nbf) и время выпуска (iat)
 * проверяются с допуском на расхождение часов.
 */
final class Hs256
{
    private const ALGORITHM = 'HS256';

    /** @param  array<string, mixed>  $claims */
    public static function encode(array $claims, string $secret, string $algorithm = self::ALGORITHM): string
    {
        if ($algorithm !== self::ALGORITHM) {
            throw new \InvalidArgumentException('Поддерживается только HS256.');
        }
        $signing = self::b64(json_encode(['typ' => 'JWT', 'alg' => self::ALGORITHM])).'.'.self::b64(json_encode($claims, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

        return $signing.'.'.self::b64(hash_hmac('sha256', $signing, $secret, true));
    }

    /** Claims токена или null при любой ошибке (подпись, срок, формат, другой алгоритм). */
    public static function decode(string $token, string $secret, int $leewaySeconds = 0): ?object
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3 || $parts[2] === '' || strlen($token) > 8192) {
            return null;
        }
        $header = self::json($parts[0]);
        if ($header === null || ($header->alg ?? null) !== self::ALGORITHM) {
            return null;
        }
        $signature = self::unb64($parts[2]);
        if ($signature === null || ! hash_equals(hash_hmac('sha256', $parts[0].'.'.$parts[1], $secret, true), $signature)) {
            return null;
        }
        $claims = self::json($parts[1]);
        if ($claims === null) {
            return null;
        }

        $now = time();
        foreach (['nbf', 'iat'] as $name) {
            if (isset($claims->$name) && (! is_numeric($claims->$name) || $claims->$name > $now + $leewaySeconds)) {
                return null;
            }
        }
        if (isset($claims->exp) && (! is_numeric($claims->exp) || $now - $leewaySeconds >= $claims->exp)) {
            return null;
        }

        return $claims;
    }

    private static function json(string $segment): ?object
    {
        $raw = self::unb64($segment);
        $value = $raw === null ? null : json_decode($raw);

        return is_object($value) ? $value : null;
    }

    private static function b64(string $raw): string
    {
        return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
    }

    private static function unb64(string $segment): ?string
    {
        if ($segment === '' || preg_match('/^[A-Za-z0-9_-]+$/', $segment) !== 1) {
            return null;
        }
        $decoded = base64_decode(strtr($segment, '-_', '+/').str_repeat('=', (4 - strlen($segment) % 4) % 4), true);

        return $decoded === false ? null : $decoded;
    }
}
