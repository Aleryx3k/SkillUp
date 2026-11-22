<?php

namespace App\Support;

/** Правила JavaScript, от которых зависит совместимость ответов с Node-версией API. */
final class Js
{
    /**
     * Отличает JSON-массив ([a, b]) от JSON-объекта ({"0": a, "1": b}): в PHP оба приходят как array,
     * а Node проверяет именно Array.isArray. Список — ключи 0..n-1 подряд, пустой массив тоже список.
     */
    public static function isList(array $value): bool
    {
        // array_is_list появился в PHP 8.1; проект работает на 7.4, но проверка остаётся и на будущее.
        if (function_exists('array_is_list')) {
            return array_is_list($value);
        }

        $expected = 0;
        foreach ($value as $key => $unused) {
            if ($key !== $expected) {
                return false;
            }
            ++$expected;
        }

        return true;
    }
}
