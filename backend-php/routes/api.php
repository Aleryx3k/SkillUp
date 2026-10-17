<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\ForumController;
use App\Http\Controllers\Api\LessonController;
use App\Http\Controllers\Api\QuizCatalogController;
use App\Http\Controllers\Api\QuizController;
use App\Http\Controllers\Api\ScheduleController;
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

    // Блок 2.3: курсы, уроки, прогресс, форум, расписание (backend/src/routes/api.ts).
    Route::middleware(['json-only', 'jwt'])->group(function (): void {
        Route::get('courses', [CourseController::class, 'index']);
        Route::get('courses/{id}', [CourseController::class, 'show']);
        Route::post('courses/{id}/enroll', [CourseController::class, 'enroll']);
        Route::get('me/enrollments', [CourseController::class, 'myEnrollments']);
        Route::get('lessons/{id}', [LessonController::class, 'show']);
        Route::post('lessons/{id}/complete', [LessonController::class, 'complete']);
        Route::get('forum/{courseId}', [ForumController::class, 'index']);
        Route::post('forum/{courseId}', [ForumController::class, 'store']);
        Route::post('forum/thread/{threadId}/posts', [ForumController::class, 'reply']);
        Route::get('schedule', [ScheduleController::class, 'index']);

        Route::post('quizzes/{id}/submit', [QuizController::class, 'submit'])->middleware('throttle:quiz-submit');

        Route::middleware('role:TEACHER,ADMIN')->group(function (): void {
            Route::post('courses', [CourseController::class, 'store']);
            Route::post('courses/{id}/modules', [CourseController::class, 'storeModule']);
            Route::post('modules/{id}/lessons', [LessonController::class, 'store']);
            Route::post('forum/thread/{threadId}/resolve', [ForumController::class, 'resolve']);
            Route::post('lessons/{id}/quizzes', [QuizController::class, 'store']);
        });
    });

    // Блок 2.4: «Тесты» (dashboard.ts). Без json-only: ?limit читается из строки запроса, как в Node.
    Route::middleware('jwt')->group(function (): void {
        Route::get('me/quizzes', [QuizCatalogController::class, 'index']);
        Route::get('me/quiz-attempts', [QuizCatalogController::class, 'attempts']);
        Route::get('me/quizzes/{id}', [QuizCatalogController::class, 'show']);
    });

    // Блоки 2.5–2.9.
});
