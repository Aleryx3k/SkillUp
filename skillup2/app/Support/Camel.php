<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Ключи ответа API в camelCase, как у Prisma: full_name → fullName, is_2fa_enabled → is2faEnabled.
 * Колонки Eloquent названы в snake_case, поэтому ответы проходят через этот помощник
 * (docs/PHP_DESIGN.md, раздел 4).
 *
 * Что НЕ меняется:
 *  - ключи, которые не выглядят как имя колонки (`_count`, UUID, `l1-r1`): их читает фронтенд как есть;
 *  - содержимое JSON-колонок (payload вопросов, ответы студента, виджеты) — это данные, а не поля модели.
 */
final class Camel
{
    /** JSON-колонки: их значения копируются без изменений. */
    public const OPAQUE = ['payload', 'answers_payload', 'widgets'];

    /**
     * @param  array<array-key, mixed>  $data
     * @param  list<string>  $opaque  ключи, значения которых не обходятся
     */
    public static function keys(array $data, array $opaque = self::OPAQUE): array
    {
        $out = [];
        foreach ($data as $key => $value) {
            $isOpaque = is_string($key) && in_array($key, $opaque, true);
            $newKey = is_string($key) ? self::key($key) : $key;
            $out[$newKey] = is_array($value) && ! $isOpaque ? self::keys($value, $opaque) : $value;
        }

        return $out;
    }

    /** snake_case → camelCase только для «имён колонок»; остальное без изменений. */
    public static function key(string $key): string
    {
        return preg_match('/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/', $key) === 1 ? Str::camel($key) : $key;
    }
}
