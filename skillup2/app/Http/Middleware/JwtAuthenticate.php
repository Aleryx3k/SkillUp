<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\JwtTokens;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Аналог authenticateToken из Node (backend/src/middleware/auth.ts) с тем же поведением
 * и текстами ошибок, кроме одной осознанной правки (R1 в docs/PHP_DESIGN.md):
 * промежуточный токен 2FA (`pending2fa`) НЕ принимается как обычный.
 *
 * Коды как в Node: нет токена — 401, неверный/просроченный токен или нет пользователя — 403.
 * Роль всегда берётся из БД, чтобы смена прав действовала без повторного входа.
 */
class JwtAuthenticate
{
    /**
     * @readonly
     */
    private JwtTokens $tokens;
    public function __construct(JwtTokens $tokens)
    {
        $this->tokens = $tokens;
    }

    public function handle(Request $request, Closure $next): Response
    {
        // Node берёт вторую часть заголовка: "Bearer <token>".split(" ")[1].
        $parts = explode(' ', (string) $request->header('Authorization', ''));
        $token = $parts[1] ?? '';

        if ($token === '') {
            return response()->json(['error' => 'Доступ запрещен: токен отсутствует'], 401);
        }

        $claims = $this->tokens->decode($token);
        if ($claims === null || empty($claims->id) || ! is_string($claims->id) || ! empty($claims->pending2fa)) {
            return response()->json(['error' => 'Недействительный токен'], 403);
        }

        $user = User::query()->find($claims->id);
        if ($user === null) {
            return response()->json(['error' => 'Пользователь не найден'], 403);
        }

        // И для $request->user(), и для Auth/Gate/Policy (иначе Policy видят «гостя»).
        Auth::setUser($user);
        $request->setUserResolver(fn () => $user);

        return $next($request);
    }
}
