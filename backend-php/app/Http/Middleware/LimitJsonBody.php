<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Лимит тела JSON 10 МБ, как express.json({limit: "10mb"}) в Node.
 * Проверяется фактическая длина тела, а не только заявленный Content-Length.
 * Загрузки файлов (multipart) идут отдельно и ограничиваются своими правилами.
 */
class LimitJsonBody
{
    public const MAX_BYTES = 10 * 1024 * 1024;

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isJson()) {
            $declared = (int) $request->header('Content-Length', '0');
            if ($declared > self::MAX_BYTES || strlen($request->getContent()) > self::MAX_BYTES) {
                return response()->json(['error' => 'Слишком большой запрос'], 413);
            }
        }

        return $next($request);
    }
}
