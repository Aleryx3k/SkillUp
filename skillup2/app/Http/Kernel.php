<?php

namespace App\Http;

use App\Http\Middleware\AtomicThrottle;
use App\Http\Middleware\JsonBodyOnly;
use App\Http\Middleware\JwtAuthenticate;
use App\Http\Middleware\LimitJsonBody;
use App\Http\Middleware\RejectMalformedJson;
use App\Http\Middleware\RequireRole;
use App\Http\Middleware\UnescapedUnicodeJson;
use Fruitcake\Cors\HandleCors;
use Illuminate\Foundation\Http\Kernel as HttpKernel;
use Illuminate\Foundation\Http\Middleware\CheckForMaintenanceMode;
use Illuminate\Foundation\Http\Middleware\ValidatePostSize;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Routing\Middleware\ThrottleRequests;

/*
 * Приложение — только JSON-API (как Node-бэкенд): веб-страниц и сессий нет.
 * В версии Laravel 13 это делал bootstrap/app.php (withMiddleware); здесь то же самое по правилам Laravel 8.
 */
class Kernel extends HttpKernel
{
    /**
     * Глобальные middleware. TrimStrings и ConvertEmptyStringsToNull намеренно не подключены: Node не обрезает строки
     * и не превращает "" в null (пароль « pass » должен остаться как есть). Обрезка делается явно там, где её делает Node.
     * UnescapedUnicodeJson стоит глобально, чтобы и ответы обработчика ошибок шли без \u-экранирования кириллицы.
     */
    protected $middleware = [
        HandleCors::class,
        CheckForMaintenanceMode::class,
        ValidatePostSize::class,
        UnescapedUnicodeJson::class,
    ];

    protected $middlewareGroups = [
        'api' => [
            LimitJsonBody::class,
            RejectMalformedJson::class,
            SubstituteBindings::class,
        ],
    ];

    /**
     * 'throttle' — наш AtomicThrottle (лимит без гонки при параллельных запросах).
     */
    protected $routeMiddleware = [
        'jwt' => JwtAuthenticate::class,
        'role' => RequireRole::class,
        'json-only' => JsonBodyOnly::class,
        'throttle' => AtomicThrottle::class,
    ];

    /**
     * Сначала токен и роль, потом поиск моделей по id из URL: иначе без токена по ответу 404/401 можно узнать,
     * существует ли запись, а студент на маршруте админа получит 404 вместо 403. Токен проверяется и раньше
     * ограничителя попыток: так лимиты для вошедших считаются по пользователю.
     */
    protected $middlewarePriority = [
        JwtAuthenticate::class,
        JsonBodyOnly::class,
        ThrottleRequests::class,
        AtomicThrottle::class,
        RequireRole::class,
        SubstituteBindings::class,
    ];
}
