<?php

namespace App\Support;

/** Разбор полей тела запроса так, как их читал Node, но с понятными ошибками вместо зависшего запроса. */
final class Input
{
    /**
     * Порядковый номер: `orderNum || 1` в Node (0, "", null, false и отсутствие дают 1).
     * Возвращает null, если значение не целое число (вызывающий отвечает 400).
     */
    public static function orderNum(mixed $value): ?int
    {
        if (! $value) {
            return 1;
        }
        if (is_string($value) && preg_match('/^-?[0-9]{1,10}$/', $value) === 1) {
            $value = (int) $value;
        }
        if (is_float($value) && is_finite($value) && floor($value) === $value) {
            $value = (int) $value;
        }

        return is_int($value) && abs($value) <= 2147483647 ? $value : null;
    }

    /** `Number(track) === 1 ? 1 : 0`. */
    public static function track(mixed $value): int
    {
        $v = $value === true ? 1 : $value;

        return (is_int($v) || is_float($v) || (is_string($v) && is_numeric($v))) && $v == 1 ? 1 : 0;
    }
}
