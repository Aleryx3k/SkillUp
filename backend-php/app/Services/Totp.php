<?php

namespace App\Services;

use Endroid\QrCode\Builder\Builder;
use OTPHP\TOTP as OtpTotp;
use ParagonIE\ConstantTime\Base32;

/**
 * Одноразовые коды 2FA (TOTP: SHA-1, 6 цифр, шаг 30 с) — как speakeasy в Node.
 * Секреты base32 совместимы: коды из приложений-аутентификаторов, настроенных на Node, подходят.
 */
final class Totp
{
    private const STEP = 30;

    /** Новый секрет: 32 случайных байта в base32 (как speakeasy.generateSecret по умолчанию). */
    public function generateSecret(): string
    {
        return rtrim(Base32::encodeUpper(random_bytes(32)), '=');
    }

    /** Ссылка otpauth:// с подписью «SkillUp (email)», как name в speakeasy. */
    public function provisioningUri(string $secret, string $email): string
    {
        $totp = OtpTotp::createFromSecret($secret);
        $totp->setLabel("SkillUp ({$email})");

        return $totp->getProvisioningUri();
    }

    /** QR-код ссылки как data:image/png;base64,… (как QRCode.toDataURL в Node). */
    public function qrDataUri(string $uri): string
    {
        return (new Builder(data: $uri, size: 240, margin: 8))->build()->getDataUri();
    }

    /**
     * Проверка кода с допуском ±1 шаг (window: 1 в speakeasy). Сравнение постоянного времени.
     * Код — ровно 6 цифр; всё остальное сразу неверно (в Node поведение на мусоре не определялось).
     */
    public function verify(string $secret, mixed $code): bool
    {
        if (! is_string($code) && ! is_int($code)) {
            return false;
        }
        $code = (string) $code;
        if (preg_match('/^\d{6}$/', $code) !== 1) {
            return false;
        }

        $totp = OtpTotp::createFromSecret($secret);
        $now = time();
        $ok = false;
        foreach ([-self::STEP, 0, self::STEP] as $offset) {
            $ok = hash_equals($totp->at($now + $offset), $code) || $ok;
        }

        return $ok;
    }

    /** Текущий код (для тестов и проверки настройки). */
    public function now(string $secret): string
    {
        return OtpTotp::createFromSecret($secret)->at(time());
    }
}
