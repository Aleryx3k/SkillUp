<?php

namespace App\Providers;

use Illuminate\Foundation\Support\Providers\RouteServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Route;

/**
 * Маршруты API без префикса /api (как у Node-бэкенда: /v1/..., /health, /storage/...). Ограничители запросов
 * (RateLimiter::for) заданы в AppServiceProvider.
 */
class RouteServiceProvider extends ServiceProvider
{
    public function boot()
    {
        $this->routes(function () {
            Route::middleware('api')->group(base_path('routes/api.php'));
        });
    }
}
