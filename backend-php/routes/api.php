<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

/*
 * API SkillUp. Пути и методы совпадают с Node-бэкендом (docs/inventory/*.md):
 * всё под /v1, авторизация — /v1/auth, админка — /v1/admin, проверка живости — /health.
 * Маршруты добавляются по блокам переноса (docs/PHP_DESIGN.md, раздел 11).
 */

Route::get('/health', HealthController::class);

Route::prefix('v1')->group(function (): void {

    // Блок 2.2: вход, регистрация, 2FA, профиль (backend/src/routes/auth.ts).
    Route::prefix('auth')->middleware('json-only')->controller(AuthController::class)->group(function (): void {
        Route::post('register', 'register')->middleware('throttle:register');
        Route::post('login', 'login')->middleware('throttle:login');
        Route::post('2fa/verify-login', 'verifyLogin')->middleware('throttle:two-factor');

        Route::middleware('jwt')->group(function (): void {
            Route::get('me', 'me');
            Route::patch('me', 'updateMe');
            Route::post('change-password', 'changePassword')->middleware('throttle:two-factor');
            Route::post('2fa/setup', 'setupTwoFactor');
            Route::post('2fa/enable', 'enableTwoFactor')->middleware('throttle:two-factor');
        });
    });

    // Блок 2.2: администрирование (backend/src/routes/admin.ts). Весь раздел — только ADMIN.
    Route::prefix('admin')->middleware(['json-only', 'jwt', 'role:ADMIN'])->controller(AdminController::class)->group(function (): void {
        Route::get('users', 'users');
        Route::post('users', 'createUser');
        Route::patch('users/{id}/role', 'updateRole');
        Route::patch('users/{id}/2fa', 'updateTwoFactor');
        Route::get('audit', 'audit');
    });

    // Блоки 2.3–2.9.
});
