<?php

namespace App\Support;

/** Строковые правила, совпадающие с JavaScript. */
final class Text
{
    /** Корректный UTF-8: multipart и urlencoded-поля не проходят проверку JSON-разбора, а MySQL такие строки не принимает. */
    public static function valid(string ...$values): bool
    {
        foreach ($values as $value) {
            // Не UTF-8, управляющие символы (кроме табуляции и переводов строк) и символы смены направления текста
            // (подмена отображения ника в таблице лидеров).
            if (! mb_check_encoding($value, 'UTF-8') || preg_match('/[\x{0}-\x{8}\x{B}\x{C}\x{E}-\x{1F}\x{7F}\x{202A}-\x{202E}\x{2066}-\x{2069}\x{200E}\x{200F}]/u', $value) === 1) {
                return false;
            }
        }

        return true;
    }

    /** String.prototype.slice(0, $units): обрезка по единицам UTF-16, как в JS (эмодзи — две единицы). */
    public static function sliceUtf16(string $value, int $units): string
    {
        $utf16 = mb_convert_encoding($value, 'UTF-16LE', 'UTF-8');
        if (strlen($utf16) <= $units * 2) {
            return $value;
        }
        $cut = (string) substr($utf16, 0, $units * 2);
        // Разрезанная пополам суррогатная пара (верхняя половина в конце) не должна остаться.
        $last = ord($cut[strlen($cut) - 1]) << 8 | ord($cut[strlen($cut) - 2]);
        if ($last >= 0xD800 && $last <= 0xDBFF) {
            $cut = (string) substr($cut, 0, -2);
        }

        return mb_convert_encoding($cut, 'UTF-8', 'UTF-16LE');
    }

    /** String.prototype.trim: убирает и Unicode-пробелы (NBSP, BOM и др.), а не только ASCII. */
    public static function trim(string $value): string
    {
        return preg_replace('/^[\p{Z}\t\n\x{0B}\f\r\x{FEFF}]+|[\p{Z}\t\n\x{0B}\f\r\x{FEFF}]+$/u', '', $value) ?? $value;
    }
}
