<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Endroid\QrCode\Builder\Builder;

/**
 * Одноразовые коды 2FA (TOTP по RFC 6238: SHA-1, 6 цифр, шаг 30 с) — как speakeasy в Node. Своя небольшая реализация:
 * готовая библиотека otphp для PHP 7.4 заблокирована Composer из-за известных уязвимостей.
 * Повторное использование кода (в Node код действовал всё окно ±30 с) отклоняется: шаг запоминается в кэше.
 * Секреты base32 совместимы: коды из приложений-аутентификаторов, настроенных на Node, подходят.
 */
final class Totp
{
    private const STEP = 30;

    /** Новый секрет: 32 случайных байта в base32 (как speakeasy.generateSecret по умолчанию). */
    public function generateSecret(): string
    {
        return self::base32Encode(random_bytes(32));
    }

    /** Ссылка otpauth:// с подписью «SkillUp (email)», как name в speakeasy. */
    public function provisioningUri(string $secret, string $email): string
    {
        return 'otpauth://totp/'.rawurlencode("SkillUp ({$email})").'?secret='.rawurlencode($secret);
    }

    /** QR-код ссылки как data:image/png;base64,… (как QRCode.toDataURL в Node). */
    public function qrDataUri(string $uri): string
    {
        return Builder::create()->data($uri)->size(240)->margin(8)->build()->getDataUri();
    }

    /**
     * Проверка кода с допуском ±1 шаг (window: 1 в speakeasy). Сравнение постоянного времени.
     * Код — ровно 6 цифр; всё остальное сразу неверно (в Node поведение на мусоре не определялось).
     * @param mixed $code
     */
    public function verify(string $secret, $code, ?string $scope = null): bool
    {
        $step = $this->matchedStep($secret, $code);
        if ($step === null) {
            return false;
        }

        return $scope === null || $this->consume($scope, $secret, $step);
    }

    /** Шаг, которому соответствует код (допуск ±1 шаг), или null. Ничего не запоминает: код остаётся годным.
     * @param mixed $code */
    public function matchedStep(string $secret, $code): ?int
    {
        if (! is_string($code) && ! is_int($code)) {
            return null;
        }
        $code = (string) $code;
        if (preg_match('/^\d{6}$/', $code) !== 1) {
            return null;
        }

        $now = time();
        $matched = null;
        foreach ([-self::STEP, 0, self::STEP] as $offset) {
            if (hash_equals($this->codeAt($secret, $now + $offset), $code) && $matched === null) {
                $matched = intdiv($now + $offset, self::STEP);
            }
        }

        return $matched;
    }

    /**
     * Код одноразовый: шаг запоминается на всё окно действия (±1 шаг), повтор подслушанного кода не проходит.
     * Атомарно: два одновременных запроса с одним кодом пройдёт только один (Cache::add; кэш — database/redis, не array/file).
     */
    public function consume(string $scope, string $secret, int $step): bool
    {
        return Cache::add("totp-used:{$scope}:".substr(hash('sha256', $secret), 0, 12).":{$step}", 1, self::STEP * 4);
    }

    /** Текущий код (для тестов и проверки настройки). */
    public function now(string $secret): string
    {
        return $this->codeAt($secret, time());
    }

    /** Код на заданный момент (секунды Unix): HMAC-SHA1 от номера шага и «динамическое усечение» по RFC 4226. */
    public function codeAt(string $secret, int $time): string
    {
        $key = self::base32Decode($secret);
        $hash = hash_hmac('sha1', pack('N*', 0, intdiv($time, self::STEP)), $key, true);
        $offset = ord($hash[19]) & 0x0F;
        $value = ((ord($hash[$offset]) & 0x7F) << 24) | (ord($hash[$offset + 1]) << 16) | (ord($hash[$offset + 2]) << 8) | ord($hash[$offset + 3]);

        return str_pad((string) ($value % 1000000), 6, '0', STR_PAD_LEFT);
    }

    private const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    /** Base32 (RFC 4648) заглавными буквами без знаков «=». */
    private static function base32Encode(string $raw): string
    {
        $bits = '';
        foreach (str_split($raw) as $char) {
            $bits .= str_pad(decbin(ord($char)), 8, '0', STR_PAD_LEFT);
        }
        $out = '';
        foreach (str_split($bits, 5) as $chunk) {
            $out .= self::ALPHABET[bindec(str_pad($chunk, 5, '0', STR_PAD_RIGHT))];
        }

        return $out;
    }

    /** Обратное преобразование; регистр, пробелы и «=» игнорируются, чужие символы отбрасываются. */
    private static function base32Decode(string $encoded): string
    {
        $bits = '';
        foreach (str_split(strtoupper($encoded)) as $char) {
            $pos = strpos(self::ALPHABET, $char);
            if ($pos !== false) {
                $bits .= str_pad(decbin($pos), 5, '0', STR_PAD_LEFT);
            }
        }
        $out = '';
        foreach (str_split($bits, 8) as $byte) {
            if (strlen($byte) === 8) {
                $out .= chr(bindec($byte));
            }
        }

        return $out;
    }
}
