<?php

namespace App\Support;

/** Строковые правила, совпадающие с JavaScript. */
final class Text
{
    /** Корректный UTF-8: multipart и urlencoded-поля не проходят проверку JSON-разбора, а MySQL такие строки не принимает. */
    public static function valid(string ...$values): bool
    {
        foreach ($values as $value) {
            if (! mb_check_encoding($value, 'UTF-8') || str_contains($value, "\0")) {
                return false;
            }
        }

        return true;
    }

    /** String.prototype.trim: убирает и Unicode-пробелы (NBSP, BOM и др.), а не только ASCII. */
    public static function trim(string $value): string
    {
        return preg_replace('/^[\p{Z}\t\n\x{0B}\f\r\x{FEFF}]+|[\p{Z}\t\n\x{0B}\f\r\x{FEFF}]+$/u', '', $value) ?? $value;
    }
}
