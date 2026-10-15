<?php

use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

/*
 * API SkillUp. Пути и методы совпадают с Node-бэкендом (docs/inventory/*.md):
 * всё под /v1, авторизация — /v1/auth, админка — /v1/admin, проверка живости — /health.
 * Маршруты добавляются по блокам переноса (docs/PHP_DESIGN.md, раздел 11).
 */

Route::get('/health', HealthController::class);

Route::prefix('v1')->group(function (): void {
    // Блоки 2.2–2.9.
});
