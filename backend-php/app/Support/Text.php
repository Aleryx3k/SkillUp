<?php

namespace App\Support;

/** Строковые правила, совпадающие с JavaScript. */
final class Text
{
    /** String.prototype.trim: убирает и Unicode-пробелы (NBSP, BOM и др.), а не только ASCII. */
    public static function trim(string $value): string
    {
        return preg_replace('/^[\p{Z}\t\n\x{0B}\f\r\x{FEFF}]+|[\p{Z}\t\n\x{0B}\f\r\x{FEFF}]+$/u', '', $value) ?? $value;
    }
}
