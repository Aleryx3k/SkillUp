<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Тело с Content-Type: application/json, которое не разбирается как JSON, получает 400.
 * Laravel по умолчанию молча превращает такое тело в пустой массив, а Node отвечал 500;
 * явный 400 — осознанное улучшение (docs/PHP_DESIGN.md, раздел 4).
 */
class RejectMalformedJson
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isJson()) {
            $raw = $request->getContent();
            if (trim($raw) !== '') {
                json_decode($raw);
                if (json_last_error() !== JSON_ERROR_NONE) {
                    return response()->json(['error' => 'Некорректный JSON в теле запроса'], 400);
                }
            }
        }

        return $next($request);
    }
}
