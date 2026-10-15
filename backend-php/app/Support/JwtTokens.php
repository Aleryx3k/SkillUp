<?php

namespace App\Support;

use App\Models\User;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;
use Throwable;

/**
 * Выпуск и проверка JWT (HS256). Формат совпадает с Node-бэкендом:
 * обычный токен — {id, role, email, iat, exp}, промежуточный токен 2FA — {id, pending2fa: true, iat, exp}.
 */
final class JwtTokens
{
    private const ALGORITHM = 'HS256';

    private const CLOCK_LEEWAY_SECONDS = 60;

    public function __construct(
        private readonly string $secret,
        private readonly int $ttl,
        private readonly int $pendingTtl,
    ) {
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

        return JWT::encode([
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

        return JWT::encode([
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
        // Допуск на расхождение часов: php-jwt отвергает iat «из будущего», а Node его не проверял.
        JWT::$leeway = self::CLOCK_LEEWAY_SECONDS;

        try {
            return JWT::decode($token, new Key($this->secret, self::ALGORITHM));
        } catch (Throwable) {
            return null;
        }
    }
}
