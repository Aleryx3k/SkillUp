<?php

use App\Http\Middleware\AtomicThrottle;
use App\Http\Middleware\JsonBodyOnly;
use App\Http\Middleware\JwtAuthenticate;
use App\Http\Middleware\LimitJsonBody;
use App\Http\Middleware\RejectMalformedJson;
use App\Http\Middleware\RequireRole;
use App\Http\Middleware\UnescapedUnicodeJson;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Foundation\Http\Middleware\ConvertEmptyStringsToNull;
use Illuminate\Foundation\Http\Middleware\TrimStrings;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/*
 * Приложение — только JSON-API (как Node-бэкенд): веб-страниц и сессий нет.
 * Все ошибки отдаются в формате Node: {"error": "текст"} (docs/PHP_DESIGN.md, раздел 4).
 */
return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        apiPrefix: '',
        commands: __DIR__.'/../routes/console.php',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'jwt' => JwtAuthenticate::class,
            'role' => RequireRole::class,
            'json-only' => JsonBodyOnly::class,
            'throttle' => AtomicThrottle::class,
        ]);

        // Node не обрезает строки и не превращает "" в null: пароль « pass » должен остаться
        // как есть. Обрезка делается явно там, где её делает Node (ФИО, ник, названия).
        $middleware->remove([TrimStrings::class, ConvertEmptyStringsToNull::class]);

        $middleware->api(prepend: [LimitJsonBody::class, RejectMalformedJson::class]);
        // Глобально, чтобы и ответы обработчика ошибок шли без \u-экранирования кириллицы.
        $middleware->append(UnescapedUnicodeJson::class);

        // Сначала токен и роль, потом поиск моделей по id из URL: иначе без токена по ответу
        // 404/401 можно узнать, существует ли запись, а студент на маршруте админа получит 404 вместо 403.
        // Токен проверяется и раньше ограничителя попыток: так лимиты для вошедших считаются по пользователю.
        $middleware->prependToPriorityList(before: ThrottleRequests::class, prepend: JwtAuthenticate::class);
        $middleware->prependToPriorityList(before: ThrottleRequests::class, prepend: JsonBodyOnly::class);
        $middleware->appendToPriorityList(after: ThrottleRequests::class, append: AtomicThrottle::class);
        $middleware->prependToPriorityList(before: SubstituteBindings::class, prepend: RequireRole::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn () => true);

        // Ошибки валидации: 400 и первое сообщение, как ручные проверки в Node (решение D4).
        $exceptions->render(fn (ValidationException $e) => response()->json(
            ['error' => $e->validator->errors()->first() ?: 'Некорректные данные'],
            400,
        ));

        // abort(404, 'Курс не найден') сохраняет свой текст; служебные тексты Laravel заменяются.
        $exceptions->render(function (ModelNotFoundException|NotFoundHttpException $e) {
            $message = $e instanceof NotFoundHttpException && $e->getPrevious() === null ? $e->getMessage() : '';
            if ($message === '' || str_starts_with($message, 'The route ')) {
                $message = 'Не найдено';
            }

            return response()->json(['error' => $message], 404);
        });

        // HTTP-исключения. Свой текст из abort(код, 'текст') сохраняется; английские тексты
        // самого фреймворка (405, 413, 429, отказ Policy) заменяются русскими.
        $exceptions->render(function (HttpExceptionInterface $e) {
            $status = $e->getStatusCode();
            $frameworkText = match (true) {
                $e instanceof MethodNotAllowedHttpException => 'Метод не поддерживается',
                $e instanceof ThrottleRequestsException => 'Слишком много запросов. Подождите немного.',
                $e instanceof PostTooLargeException => 'Слишком большой запрос',
                $e->getPrevious() instanceof AuthorizationException => 'Недостаточно прав доступа',
                default => null,
            };
            $fallback = [401 => 'Требуется авторизация', 403 => 'Недостаточно прав доступа', 413 => 'Слишком большой запрос'];
            $message = $frameworkText ?? ($e->getMessage() !== '' ? $e->getMessage() : ($fallback[$status] ?? 'Ошибка запроса'));

            return response()->json(['error' => $message], $status, $e->getHeaders());
        });

        // Всё остальное — 500 с тем же текстом, что в Node. Подробности пишутся в лог и только
        // в локальной разработке попадают в поле debug (в production — никогда: там нет и APP_DEBUG).
        $exceptions->render(function (Throwable $e) {
            // Готовый ответ (abort(response(...)) и т.п.) отдаём как есть.
            if ($e instanceof HttpResponseException) {
                return $e->getResponse();
            }
            if ($e instanceof AuthenticationException) {
                return response()->json(['error' => 'Требуется авторизация'], 401);
            }

            $body = ['error' => 'Внутренняя ошибка сервера'];
            if (config('app.debug') && app()->environment('local')) {
                $body['debug'] = [
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                    'at' => $e->getFile().':'.$e->getLine(),
                ];
            }

            return response()->json($body, 500);
        });
    })->create();
