<?php

namespace App\Exceptions;

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

/*
 * Все ошибки отдаются в формате Node: {"error": "текст"} (docs/PHP_DESIGN.md, раздел 4).
 * В версии Laravel 13 это делал bootstrap/app.php (withExceptions); здесь то же самое по правилам Laravel 8.
 */
class Handler extends ExceptionHandler
{
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /** Приложение — только JSON-API: ответ всегда JSON, а не страница ошибки. */
    protected function shouldReturnJson($request, Throwable $e)
    {
        return true;
    }

    public function register()
    {
        // Ошибки валидации: 400 и первое сообщение, как ручные проверки в Node (решение D4).
        $this->renderable(function (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first() ?: 'Некорректные данные'], 400);
        });

        // abort(404, 'Курс не найден') сохраняет свой текст; служебные тексты Laravel заменяются.
        // (Laravel 8 перед обработчиками превращает ModelNotFoundException в NotFoundHttpException с предыдущим исключением.)
        $this->renderable(function (NotFoundHttpException $e) {
            $message = $e->getPrevious() === null ? $e->getMessage() : '';
            if ($message === '' || strpos($message, 'The route ') === 0) {
                $message = 'Не найдено';
            }

            return response()->json(['error' => $message], 404);
        });
        $this->renderable(function (ModelNotFoundException $e) {
            return response()->json(['error' => 'Не найдено'], 404);
        });

        // HTTP-исключения. Свой текст из abort(код, 'текст') сохраняется; английские тексты
        // самого фреймворка (405, 413, 429, отказ Policy) заменяются русскими.
        $this->renderable(function (HttpExceptionInterface $e) {
            $status = $e->getStatusCode();
            $frameworkText = null;
            if ($e instanceof MethodNotAllowedHttpException) {
                $frameworkText = 'Метод не поддерживается';
            } elseif ($e instanceof ThrottleRequestsException) {
                $frameworkText = 'Слишком много запросов. Подождите немного.';
            } elseif ($e instanceof PostTooLargeException) {
                $frameworkText = 'Слишком большой запрос';
            } elseif ($e->getPrevious() instanceof AuthorizationException) {
                $frameworkText = 'Недостаточно прав доступа';
            }
            $fallback = [401 => 'Требуется авторизация', 403 => 'Недостаточно прав доступа', 413 => 'Слишком большой запрос'];
            $message = $frameworkText ?? ($e->getMessage() !== '' ? $e->getMessage() : ($fallback[$status] ?? 'Ошибка запроса'));

            return response()->json(['error' => $message], $status, $e->getHeaders());
        });

        // Всё остальное — 500 с тем же текстом, что в Node. Подробности пишутся в лог и только
        // в локальной разработке попадают в поле debug (в production — никогда: там нет и APP_DEBUG).
        $this->renderable(function (Throwable $e) {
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
                    'exception' => get_class($e),
                    'message' => $e->getMessage(),
                    'at' => $e->getFile().':'.$e->getLine(),
                ];
            }

            return response()->json($body, 500);
        });
    }
}
