<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Endroid\QrCode\Builder\Builder;
use OTPHP\TOTP as OtpTotp;
use ParagonIE\ConstantTime\Base32;

/**
 * Одноразовые коды 2FA (TOTP: SHA-1, 6 цифр, шаг 30 с) — как speakeasy в Node.
 * Повторное использование кода (в Node код действовал всё окно ±30 с) отклоняется: шаг запоминается в кэше.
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
    public function verify(string $secret, mixed $code, ?string $scope = null): bool
    {
        $step = $this->matchedStep($secret, $code);
        if ($step === null) {
            return false;
        }

        return $scope === null || $this->consume($scope, $secret, $step);
    }

    /** Шаг, которому соответствует код (допуск ±1 шаг), или null. Ничего не запоминает: код остаётся годным. */
    public function matchedStep(string $secret, mixed $code): ?int
    {
        if (! is_string($code) && ! is_int($code)) {
            return null;
        }
        $code = (string) $code;
        if (preg_match('/^\d{6}$/', $code) !== 1) {
            return null;
        }

        $totp = OtpTotp::createFromSecret($secret);
        $now = time();
        $matched = null;
        foreach ([-self::STEP, 0, self::STEP] as $offset) {
            if (hash_equals($totp->at($now + $offset), $code) && $matched === null) {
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
        return OtpTotp::createFromSecret($secret)->at(time());
    }
}
