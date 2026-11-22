<?php

namespace App\Support;

use App\Models\User;
use RuntimeException;

/**
 * Выпуск и проверка JWT (HS256). Формат совпадает с Node-бэкендом:
 * обычный токен — {id, role, email, iat, exp}, промежуточный токен 2FA — {id, pending2fa: true, iat, exp}.
 */
final class JwtTokens
{
    /**
     * @readonly
     */
    private string $secret;
    /**
     * @readonly
     */
    private int $ttl;
    /**
     * @readonly
     */
    private int $pendingTtl;
    private const ALGORITHM = 'HS256';

    private const CLOCK_LEEWAY_SECONDS = 60;

    public function __construct(
        string $secret,
        int $ttl,
        int $pendingTtl
    ) {
        $this->secret = $secret;
        $this->ttl = $ttl;
        $this->pendingTtl = $pendingTtl;
        if (strlen($secret) < 32) {
            throw new RuntimeException('JWT_SECRET должен быть не короче 32 символов (HS256).');
        }
    }

    public static function fromConfig(): self
    {
        return new self(
            (string) config('skillup.jwt.secret'),
            (int) config('skillup.jwt.ttl'),
            (int) config('skillup.jwt.pending_ttl'),
        );
    }

    /** Обычный токен доступа. Роль в нём только для клиента: сервер всегда берёт роль из БД. */
    public function issue(User $user): string
    {
        $now = time();

        return Hs256::encode([
            'id' => $user->id,
            'role' => $user->role,
            'email' => $user->email,
            'iat' => $now,
            'exp' => $now + $this->ttl,
        ], $this->secret, self::ALGORITHM);
    }

    /** Промежуточный токен после проверки пароля, когда у пользователя включена 2FA. */
    public function issuePending(User $user): string
    {
        $now = time();

        return Hs256::encode([
            'id' => $user->id,
            'pending2fa' => true,
            'iat' => $now,
            'exp' => $now + $this->pendingTtl,
        ], $this->secret, self::ALGORITHM);
    }

    /**
     * Проверяет подпись и срок. Возвращает claims или null при любой ошибке
     * (неверная подпись, истёк срок, мусор вместо токена, другой алгоритм).
     */
    public function decode(string $token): ?object
    {
        // Допуск на расхождение часов: iat «из будущего» отвергается, а Node его не проверял.
        return Hs256::decode($token, $this->secret, self::CLOCK_LEEWAY_SECONDS);
    }
}
