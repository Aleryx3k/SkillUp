<?php

namespace App\Support;

/** Разбор полей тела запроса так, как их читал Node, но с понятными ошибками вместо зависшего запроса. */
final class Input
{
    /**
     * Порядковый номер: `orderNum || 1` в Node (0, "", null, false и отсутствие дают 1).
     * Возвращает null, если значение не целое число (вызывающий отвечает 400).
     * @param mixed $value
     */
    public static function orderNum($value): ?int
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

    /** Number(value) из JS: null → 0, булево → 0/1, пустая строка → 0, число или число в строке → оно же, остальное → NAN.
     * @param mixed $value */
    public static function jsNumber($value): float
    {
        if ($value === null) {
            return 0.0;
        }
        if (is_bool($value)) {
            return $value ? 1.0 : 0.0;
        }
        if (is_int($value) || is_float($value)) {
            return (float) $value;
        }
        if (is_string($value)) {
            $trimmed = Text::trim($value);

            return $trimmed === '' ? 0.0 : (is_numeric($trimmed) ? (float) $trimmed : NAN);
        }

        return NAN;
    }

    /** Истинность по правилам JS: ложны только null, false, 0, пустая строка (строка "0" — истинна).
     * @param mixed $value */
    public static function jsTruthy($value): bool
    {
        return ! ($value === null || $value === false || $value === 0 || $value === 0.0 || $value === '');
    }

    /**
     * Срок сдачи: только ISO-8601 (дата, дата со временем, смещение или Z), реальная дата, год 1970–9999.
     * Дата без времени — UTC (как в JS), время без смещения — в skillup.display_timezone. Возвращает null для чего угодно другого (вызывающий отвечает 400).
     * @param mixed $value
     */
    public static function isoDate($value): ?\Illuminate\Support\Carbon
    {
        if (! is_string($value) || preg_match('/^(\d{4})-(\d{2})-(\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/', $value, $m) !== 1) {
            return null;
        }
        if ((int) $m[1] < 1970 || ! checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
            return null;
        }
        try {
            // Как в JS: дата без времени (YYYY-MM-DD) — UTC, а время без смещения (datetime-local из браузера) —
            // местное, то есть в часовом поясе отображения.
            $zone = preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1 ? 'UTC' : (string) config('skillup.display_timezone');
            $date = \Illuminate\Support\Carbon::parse($value, $zone);
        } catch (\Throwable $exception) {
            return null;
        }
        // Диапазон проверяется по UTC: MySQL хранит годы 1000–9999, а API — с 1970.
        $utcYear = (int) $date->copy()->utc()->format('Y');

        return $utcYear >= 1970 && $utcYear <= 9999 ? $date : null;
    }

    /** `Number(track) === 1 ? 1 : 0`.
     * @param mixed $value */
    public static function track($value): int
    {
        $v = $value === true ? 1 : $value;

        return (is_int($v) || is_float($v) || (is_string($v) && is_numeric($v))) && $v == 1 ? 1 : 0;
    }
}
