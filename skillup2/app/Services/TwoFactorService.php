<?php

namespace App\Services;

use App\Models\User;
use App\Support\JwtTokens;
use Illuminate\Support\Facades\Cache;

/**
 * Сценарии 2FA (TOTP), вынесенные из AuthController: подготовка нового секрета, его подтверждение и разбор
 * промежуточного токена входа. Ошибки возвращаются текстом (null — успех): контроллер сам выбирает код ответа.
 * Осознанное отличие от Node (R2): действующая 2FA не отключается при /2fa/setup, новый секрет ждёт кода в /2fa/enable.
 */
final class TwoFactorService
{
    /** @var Totp */
    private $totp;

    /** @var JwtTokens */
    private $tokens;

    public function __construct(Totp $totp, JwtTokens $tokens)
    {
        $this->totp = $totp;
        $this->tokens = $tokens;
    }

    /** Новый секрет (хранится в кэше зашифрованным до подтверждения) и QR-код для приложения-аутентификатора. */
    public function beginSetup(User $user): array
    {
        $secret = $this->totp->generateSecret();
        Cache::put(self::pendingSecretKey($user), encrypt($secret), (int) config('skillup.pending_totp_ttl'));

        return [
            'qr' => $this->totp->qrDataUri($this->totp->provisioningUri($secret, $user->email)),
            'secret' => $secret,
        ];
    }

    /**
     * Включает 2FA. Возвращает текст ошибки (HTTP 400) или null, если секрет сохранён.
     *
     * @param mixed $code
     * @param mixed $currentCode
     */
    public function enable(User $user, $code, $currentCode): ?string
    {
        $pending = Cache::get(self::pendingSecretKey($user));

        // Новый секрет из /2fa/setup; без него — сохранённый (как в Node: повторное включение безвредно).
        $secret = $pending !== null ? decrypt($pending) : $user->totp_secret;
        if (! $secret) {
            return 'Сначала настройте 2FA';
        }

        // R2: действующий второй фактор заменяется только с кодом текущего секрета. Иначе украденный
        // токен (setup + enable) подменил бы секрет и запер владельца.
        // Обе проверки идут до траты кодов: неверный второй код не сжигает верный первый, повтор в том же окне возможен.
        $steps = [];
        if ($pending !== null && $user->is_2fa_enabled && $user->totp_secret) {
            $current = $this->totp->matchedStep($user->totp_secret, $currentCode);
            if ($current === null) {
                return 'Введите код текущей 2FA (currentCode)';
            }
            $steps[] = [$user->totp_secret, $current];
        }
        $step = $this->totp->matchedStep($secret, $code);
        if ($step === null) {
            return 'Неверный код 2FA';
        }
        $steps[] = [$secret, $step];
        foreach ($steps as [$stepSecret, $stepNumber]) {
            if (! $this->totp->consume($user->id, $stepSecret, $stepNumber)) {
                return 'Этот код уже использован: подождите следующий (до 30 секунд)';
            }
        }

        $user->forceFill(['totp_secret' => $secret, 'is_2fa_enabled' => true])->save();
        Cache::forget(self::pendingSecretKey($user));

        return null;
    }

    /**
     * Проверка второго шага входа: промежуточный токен и код. Возвращает [пользователь, текст ошибки, HTTP-код ошибки];
     * при успехе — [User, null, 200].
     *
     * @param mixed $pendingToken
     * @param mixed $code
     * @return array{0: ?User, 1: ?string, 2: int}
     */
    public function verifyLogin($pendingToken, $code): array
    {
        $claims = is_string($pendingToken) ? $this->tokens->decode($pendingToken) : null;
        if ($claims === null || ! isset($claims->id) || ! is_string($claims->id)) {
            return [null, 'Сессия 2FA истекла', 403];
        }
        if (empty($claims->pending2fa)) {
            return [null, 'Неверный этап входа', 400];
        }

        $user = User::query()->find($claims->id);
        if ($user === null || ! $user->totp_secret) {
            return [null, '2FA не настроена', 400];
        }
        if (! $this->totp->verify($user->totp_secret, $code, $user->id)) {
            return [null, 'Неверный код 2FA', 400];
        }

        return [$user, null, 200];
    }

    private static function pendingSecretKey(User $user): string
    {
        return "2fa:pending-secret:{$user->id}";
    }
}
