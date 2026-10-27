<?php

use App\Models\User;
use App\Support\JwtTokens;
use App\Support\Hs256 as JWT;
use Illuminate\Support\Facades\Route;

/*
 * Матрица прав (docs/PHP_DESIGN.md, раздел 10, уровень 3): каждый маршрут /v1 × кто спрашивает.
 * Новый маршрут без записи здесь роняет последний тест, чтобы права не забыли проверить.
 * Блоки 2.3–2.9 дописывают свои маршруты в эти списки.
 */

const PUBLIC_ROUTES = [
    'POST v1/auth/register',
    'POST v1/auth/login',
    'POST v1/auth/2fa/verify-login',
    'GET v1/certificates/verify/{code}',
    'GET v1/public/captcha',
    'GET v1/public/contacts',
    'GET v1/public/courses',
    'GET v1/public/courses/{id}',
    'GET v1/public/teachers',
    'GET v1/public/teachers/{id}',
    'GET v1/public/reviews',
    'POST v1/public/applications',
    'POST v1/public/support/tickets',
    'GET v1/public/support/tickets/{token}',
    'POST v1/public/support/tickets/{token}/messages',
    'GET v1/videos/key-signed/{lessonId}',
];

/** Любой вошедший пользователь. */
const SIGNED_IN_ROUTES = [
    'GET v1/auth/me',
    'PATCH v1/auth/me',
    'POST v1/auth/change-password',
    'POST v1/auth/2fa/setup',
    'POST v1/auth/2fa/enable',
    'GET v1/courses',
    'GET v1/courses/{id}',
    'POST v1/courses/{id}/enroll',
    'POST v1/courses/{id}/reviews',
    'GET v1/me/enrollments',
    'GET v1/lessons/{id}',
    'GET v1/lessons/{id}/video',
    'GET v1/videos/key/{lessonId}',
    'GET v1/videos/{lessonId}/playlist.m3u8',
    'GET v1/media/capabilities',
    'POST v1/lessons/{id}/complete',
    'GET v1/forum/{courseId}',
    'POST v1/forum/{courseId}',
    'POST v1/forum/thread/{threadId}/posts',
    'GET v1/schedule',
    'POST v1/quizzes/{id}/submit',
    'GET v1/me/quizzes',
    'GET v1/me/quiz-attempts',
    'GET v1/me/quizzes/{id}',
    'GET v1/lessons/{id}/assignments',
    'GET v1/assignments/{id}/my-submission',
    'POST v1/assignments/{id}/submit',
    'GET v1/me/assignments',
    'GET v1/lessons/{id}/materials',
    'POST v1/courses/{id}/certificate',
    'GET v1/certificates',
    'GET v1/me/dashboard',
    'GET v1/me/courses',
    'GET v1/lessons/{id}/note',
    'PUT v1/lessons/{id}/note',
    'GET v1/me/preferences',
    'PATCH v1/me/preferences',
    'GET v1/events',
    'POST v1/events/{id}/rsvp',
    'GET v1/lab/tasks',
    'POST v1/lab/tasks/{code}/check',
    'POST v1/lab/tasks/{code}/complete',
    'GET v1/me/notifications',
    'GET v1/me/notifications/unread-count',
    'POST v1/notifications/{id}/read',
    'POST v1/me/notifications/read-all',
    'GET v1/rating/me',
    'GET v1/rating',
    'POST v1/me/activity',
    'GET v1/webinars',
    'GET v1/webinars/{id}',
    'GET v1/webinars/{id}/token',
    'POST v1/webinars/{id}/attendance',
    'POST v1/webinars/{id}/attendance/leave',
    'GET v1/webinars/{id}/poll',
    'POST v1/webinars/{id}/poll',
    'GET v1/webinars/{id}/messages',
    'GET v1/webinars/{id}/recording',
];

/** Только TEACHER и ADMIN: студент получает 403. */
const STAFF_ROUTES = [
    'POST v1/courses',
    'POST v1/courses/{id}/modules',
    'POST v1/modules/{id}/lessons',
    'POST v1/forum/thread/{threadId}/resolve',
    'POST v1/lessons/{id}/quizzes',
    'POST v1/lessons/{id}/assignments',
    'GET v1/courses/{id}/assignments',
    'POST v1/submissions/{id}/grade',
    'DELETE v1/assignments/{id}',
    'POST v1/lessons/{id}/materials',
    'DELETE v1/materials/{id}',
    'POST v1/lessons/{id}/video',
    'DELETE v1/lessons/{id}/video',
    'POST v1/lessons/{id}/video/subtitles',
    'POST v1/lessons/{id}/video/subtitles/generate',
    'GET v1/analytics/course/{id}',
    'GET v1/analytics/overview',
    'POST v1/events',
    'DELETE v1/events/{id}',
    'POST v1/webinars',
    'POST v1/webinars/{id}/live',
    'GET v1/webinars/{id}/report',
    'POST v1/webinars/{id}/recording',
    'DELETE v1/webinars/{id}/recording',
];

const ADMIN_ROUTES = [
    'GET v1/admin/users',
    'POST v1/admin/users',
    'PATCH v1/admin/users/{id}/role',
    'PATCH v1/admin/users/{id}/2fa',
    'GET v1/admin/audit',
    'GET v1/admin/applications',
    'PATCH v1/admin/applications/{id}',
    'GET v1/admin/reviews',
    'PATCH v1/admin/reviews/{id}',
    'DELETE v1/admin/reviews/{id}',
    'GET v1/admin/support/tickets',
    'GET v1/admin/support/tickets/{id}',
    'POST v1/admin/support/tickets/{id}/messages',
    'PATCH v1/admin/support/tickets/{id}',
];

/** Запрос по записи «МЕТОД путь»; параметры пути заменяются несуществующим id. */
function callRoute(string $route, array $headers = [])
{
    [$method, $uri] = explode(' ', $route, 2);
    $uri = '/'.preg_replace('/\{[^}]+\}/', '01900000-0000-7000-8000-000000000000', $uri);

    return test()->json($method, $uri, [], $headers);
}

/** Токены, которые никого не должны пускать: каждый — отдельный способ обойти вход. */
function rejectedTokens(): array
{
    $user = User::factory()->create();
    $secret = config('skillup.jwt.secret');
    $gone = User::factory()->create();
    $goneToken = app(JwtTokens::class)->issue($gone);
    $gone->delete();

    return [
        'мусор' => ['Authorization' => 'Bearer not-a-jwt'],
        'промежуточный токен 2FA' => ['Authorization' => 'Bearer '.app(JwtTokens::class)->issuePending($user)],
        'просроченный' => ['Authorization' => 'Bearer '.JWT::encode(['id' => $user->id, 'role' => 'ADMIN', 'iat' => time() - 7200, 'exp' => time() - 3600], $secret, 'HS256')],
        'чужая подпись' => ['Authorization' => 'Bearer '.JWT::encode(['id' => $user->id, 'role' => 'ADMIN', 'iat' => time(), 'exp' => time() + 60], str_repeat('x', 40), 'HS256')],
        'удалённый пользователь' => ['Authorization' => "Bearer {$goneToken}"],
    ];
}

it('маршруты для вошедших: без токена 401, любой негодный токен 403', function (string $route) {
    callRoute($route)->assertStatus(401);
    foreach (rejectedTokens() as $kind => $headers) {
        expect(callRoute($route, $headers)->status())->toBe(403, "{$route}: {$kind}");
    }
    expect(callRoute($route, bearer(User::factory()->create()))->status())->not->toBeIn([401, 403]);
})->with(SIGNED_IN_ROUTES);

it('маршруты преподавателя: без токена 401, негодный токен и студент 403, преподаватель и администратор проходят проверку роли', function (string $route) {
    callRoute($route)->assertStatus(401);
    foreach (rejectedTokens() as $kind => $headers) {
        expect(callRoute($route, $headers)->status())->toBe(403, "{$route}: {$kind}");
    }
    callRoute($route, bearer(User::factory()->create()))->assertStatus(403);
    expect(callRoute($route, bearer(User::factory()->teacher()->create()))->status())->not->toBeIn([401, 403]);
    expect(callRoute($route, bearer(User::factory()->admin()->create()))->status())->not->toBeIn([401, 403]);
})->with(STAFF_ROUTES);

it('маршруты администратора: без токена 401, негодный токен, студент и преподаватель — 403', function (string $route) {
    callRoute($route)->assertStatus(401);
    foreach (rejectedTokens() as $kind => $headers) {
        expect(callRoute($route, $headers)->status())->toBe(403, "{$route}: {$kind}");
    }
    // Роль проверяется раньше разбора тела: студент с пустым телом получает 403, а не 400.
    callRoute($route, bearer(User::factory()->create()))->assertStatus(403);
    callRoute($route, bearer(User::factory()->teacher()->create()))->assertStatus(403);
    expect(callRoute($route, bearer(User::factory()->admin()->create()))->status())->not->toBeIn([401, 403]);
})->with(ADMIN_ROUTES);

it('публичные маршруты не требуют токена', function (string $route) {
    // verify-login без промежуточного токена отвечает 403 «Сессия 2FA истекла» (как Node), поэтому
    // проверяем не код, а то, что ответ дал сам маршрут, а не проверка заголовка Authorization.
    expect(callRoute($route)->json('error'))->not->toBeIn(['Доступ запрещен: токен отсутствует', 'Недействительный токен']);
})->with(PUBLIC_ROUTES);

it('каждый маршрут /v1 внесён в матрицу прав', function () {
    $registered = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($r) => strncmp($r->uri(), 'v1/', strlen('v1/')) === 0)
        ->flatMap(fn ($r) => collect($r->methods())->reject(fn ($m) => $m === 'HEAD')->map(fn ($m) => "{$m} {$r->uri()}"))
        ->sort()->values()->all();
    $listed = collect(array_merge(PUBLIC_ROUTES, SIGNED_IN_ROUTES, STAFF_ROUTES, ADMIN_ROUTES))->sort()->values()->all();

    expect($registered)->toBe($listed);
});
