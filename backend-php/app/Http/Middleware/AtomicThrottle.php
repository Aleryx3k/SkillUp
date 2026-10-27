<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Routing\Middleware\ThrottleRequests;

/**
 * Штатный throttle сначала читает счётчик, потом увеличивает: параллельный залп запросов
 * проходит почти целиком. Здесь счётчик увеличивается первым (атомарно в хранилище кэша),
 * а отказ определяется по возвращённому значению.
 */
class AtomicThrottle extends ThrottleRequests
{
    protected function handleRequest($request, Closure $next, array $limits)
    {
        foreach ($limits as $limit) {
            $hits = $this->limiter->hit($limit->key, (int) round($limit->decayMinutes * 60));
            if ($hits > $limit->maxAttempts) {
                throw $this->buildException($request, $limit->key, $limit->maxAttempts, $limit->responseCallback);
            }
        }

        $response = $next($request);

        foreach ($limits as $limit) {
            $response = $this->addHeaders($response, $limit->maxAttempts, $this->calculateRemainingAttempts($limit->key, $limit->maxAttempts));
        }

        return $response;
    }
}
