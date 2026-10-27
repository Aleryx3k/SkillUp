<?php

namespace App\Support;

/**
 * UUID версии 7 (RFC 9562): 48 бит времени в миллисекундах и случайные биты, поэтому идентификаторы упорядочены по времени
 * создания (как Str::uuid7 в Laravel 13; в Laravel 8 его нет).
 */
final class Uuid7
{
    public static function make(): string
    {
        $ms = (int) floor(microtime(true) * 1000);
        $bytes = pack('NnA*', intdiv($ms, 65536), $ms % 65536, random_bytes(10));
        // Версия 7 в старших битах 7-го байта, вариант 10xx в 9-м.
        $bytes[6] = chr((ord($bytes[6]) & 0x0F) | 0x70);
        $bytes[8] = chr((ord($bytes[8]) & 0x3F) | 0x80);
        $hex = bin2hex($bytes);

        return substr($hex, 0, 8).'-'.substr($hex, 8, 4).'-'.substr($hex, 12, 4).'-'.substr($hex, 16, 4).'-'.substr($hex, 20, 12);
    }
}
