<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/**
 * Поля читаются только из JSON-тела, как в Node (там разбирается один express.json()).
 * Строка запроса и form-urlencoded тело игнорируются: иначе пароль и код 2FA можно передать в URL,
 * то есть в журналы прокси и заголовок Referer.
 */
class JsonBodyOnly
{
    public function handle(Request $request, Closure $next)
    {
        $request->query->replace([]);
        if (! $request->isJson()) {
            $request->request->replace([]);
        }

        return $next($request);
    }
}
