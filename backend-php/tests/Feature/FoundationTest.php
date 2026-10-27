<?php

use App\Models\User;
use App\Support\JwtTokens;
use App\Support\Hs256 as JWT;
use Illuminate\Http\Request;
use App\Http\Middleware\LimitJsonBody;
use App\Providers\AppServiceProvider;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;

/*
 * Блок 2.0: каркас. Тексты ошибок и коды сверены с Node (backend/src/middleware/auth.ts, app.ts).
 */

beforeEach(function () {
    // Служебные маршруты только для тестов: проверяем middleware отдельно от бизнес-маршрутов.
    Route::middleware(['api', 'jwt'])->get('/v1/__probe', fn (Request $r) => response()->json([
        'id' => $r->user()->id,
        'role' => $r->user()->role,
    ]));
    Route::middleware(['api', 'jwt', 'role:TEACHER,ADMIN'])->get('/v1/__staff', fn () => response()->json(['ok' => true]));
    Route::middleware('api')->post('/v1/__validate', function (Request $r) {
        $r->validate(['title' => 'required|string'], ['title.required' => 'Укажите название']);

        return response()->json(['ok' => true]);
    });
    Route::middleware('api')->get('/v1/__boom', function () {
        throw new RuntimeException('секретная деталь');
    });
    Route::middleware('api')->get('/v1/__abort', fn () => abort(404, 'Курс не найден'));
    // Маршруты с поиском модели по id из URL — для проверки порядка middleware.
    Route::middleware(['api', 'jwt'])->get('/v1/__user/{user}', fn (User $user) => response()->json(['id' => $user->id]));
    Route::middleware(['api', 'jwt', 'role:ADMIN'])->get('/v1/__admin/{user}', fn (User $user) => response()->json(['id' => $user->id]));
    Route::middleware(['api', 'jwt'])->get('/v1/__gate', fn () => response()->json([
        'authId' => Auth::id(),
        'allowed' => Gate::allows('be-admin'),
    ]));
    Route::middleware('api')->post('/v1/__echo', fn (Request $r) => response()->json(['body' => $r->all()]));
    Route::middleware(['api', 'throttle:1,1'])->get('/v1/__throttled', fn () => response()->json(['ok' => true]));
    Route::middleware(['api', 'jwt'])->get('/v1/__policy', function () {
        Gate::authorize('be-admin');

        return response()->json(['ok' => true]);
    });
    Gate::define('be-admin', fn (?User $u) => $u !== null && $u->role === 'ADMIN');
});

function signed(array $claims, string $secret = 'test-secret-0123456789abcdef0123456789abcdef'): string
{
    return JWT::encode($claims, $secret, 'HS256');
}

it('GET /health проверяет базу и отвечает как Node', function () {
    $this->getJson('/health')
        ->assertOk()
        ->assertJsonPath('status', 'ok')
        ->assertJsonStructure(['status', 'latencyMs']);
});

it('неизвестный маршрут — JSON 404 в формате {error}', function () {
    $this->getJson('/v1/nope')->assertNotFound()->assertExactJson(['error' => 'Не найдено']);
    $this->get('/')->assertNotFound()->assertExactJson(['error' => 'Не найдено']);
});

it('кириллица в JSON без \u-экранирования, как у Express', function () {
    expect($this->getJson('/v1/nope')->getContent())->toBe('{"error":"Не найдено"}');
    expect($this->getJson('/v1/__probe')->getContent())->toBe('{"error":"Доступ запрещен: токен отсутствует"}');
});

it('abort(404, текст) сохраняет текст ошибки', function () {
    $this->getJson('/v1/__abort')->assertNotFound()->assertExactJson(['error' => 'Курс не найден']);
});

it('неподдерживаемый метод — JSON 405', function () {
    $this->deleteJson('/health')->assertStatus(405)->assertJsonStructure(['error']);
});

it('необработанная ошибка — 500 с текстом Node, без деталей вне режима отладки', function () {
    config(['app.debug' => false]);
    $this->getJson('/v1/__boom')->assertStatus(500)->assertExactJson(['error' => 'Внутренняя ошибка сервера']);
});

it('без токена — 401 с текстом Node', function () {
    $this->getJson('/v1/__probe')->assertStatus(401)->assertExactJson(['error' => 'Доступ запрещен: токен отсутствует']);
    $this->getJson('/v1/__probe', ['Authorization' => 'Bearer'])->assertStatus(401);
});

it('мусор, чужая подпись и просроченный токен — 403 «Недействительный токен»', function () {
    $user = User::factory()->create();
    $now = time();

    foreach ([
        'not-a-jwt',
        signed(['id' => $user->id, 'iat' => $now, 'exp' => $now + 60], str_repeat('x', 40)),
        signed(['id' => $user->id, 'iat' => $now - 600, 'exp' => $now - 120]), // просрочен сильнее допуска 60 с
        signed(['role' => 'ADMIN', 'iat' => $now, 'exp' => $now + 60]),
    ] as $token) {
        $this->getJson('/v1/__probe', ['Authorization' => "Bearer {$token}"])
            ->assertStatus(403)
            ->assertExactJson(['error' => 'Недействительный токен']);
    }
});

it('R1: промежуточный токен 2FA не даёт доступа к API', function () {
    $user = User::factory()->create(['is_2fa_enabled' => true]);
    $pending = app(JwtTokens::class)->issuePending($user);

    $this->getJson('/v1/__probe', ['Authorization' => "Bearer {$pending}"])
        ->assertStatus(403)
        ->assertExactJson(['error' => 'Недействительный токен']);

    // Такой же токен, выпущенный Node (pending2fa: true без других отличий), тоже отвергается.
    $now = time();
    $nodePending = signed(['id' => $user->id, 'pending2fa' => true, 'iat' => $now, 'exp' => $now + 600]);
    $this->getJson('/v1/__probe', ['Authorization' => "Bearer {$nodePending}"])->assertStatus(403);
});

it('токен удалённого пользователя — 403 «Пользователь не найден»', function () {
    $user = User::factory()->create();
    $headers = bearer($user);
    $user->delete();

    $this->getJson('/v1/__probe', $headers)->assertStatus(403)->assertExactJson(['error' => 'Пользователь не найден']);
});

it('действующий токен пропускает, а роль берётся из БД, а не из токена', function () {
    $user = User::factory()->create(['role' => 'STUDENT']);
    $now = time();
    // Токен заявляет ADMIN (как будто роль сменили или подделали), но в БД пользователь — студент.
    $token = signed(['id' => $user->id, 'role' => 'ADMIN', 'email' => $user->email, 'iat' => $now, 'exp' => $now + 60]);

    $this->getJson('/v1/__probe', ['Authorization' => "Bearer {$token}"])
        ->assertOk()
        ->assertExactJson(['id' => $user->id, 'role' => 'STUDENT']);
    $this->getJson('/v1/__staff', ['Authorization' => "Bearer {$token}"])
        ->assertStatus(403)
        ->assertExactJson(['error' => 'Недостаточно прав доступа']);
});

it('role:TEACHER,ADMIN пропускает преподавателя и администратора', function () {
    $this->getJson('/v1/__staff', bearer(User::factory()->teacher()->create()))->assertOk();
    $this->getJson('/v1/__staff', bearer(User::factory()->admin()->create()))->assertOk();
    $this->getJson('/v1/__staff', bearer(User::factory()->create()))->assertStatus(403);
});

it('выпущенный токен содержит те же поля, что у Node, и живёт 7 дней', function () {
    $user = User::factory()->teacher()->create();
    $claims = app(JwtTokens::class)->decode(app(JwtTokens::class)->issue($user));

    expect($claims->id)->toBe($user->id)
        ->and($claims->role)->toBe('TEACHER')
        ->and($claims->email)->toBe($user->email)
        ->and($claims->exp - $claims->iat)->toBe(7 * 24 * 3600)
        ->and(isset($claims->pending2fa))->toBeFalse();
});

it('ошибка валидации — 400 и первое сообщение (решение D4)', function () {
    $this->postJson('/v1/__validate', [])->assertStatus(400)->assertExactJson(['error' => 'Укажите название']);
    $this->postJson('/v1/__validate', ['title' => 'ok'])->assertOk();
});

it('некорректный JSON в теле — 400', function () {
    $this->call('POST', '/v1/__validate', [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'], '{"title": ')
        ->assertStatus(400)
        ->assertExactJson(['error' => 'Некорректный JSON в теле запроса']);
});

it('CORS: разрешён только origin фронтенда, с credentials', function () {
    $this->call('OPTIONS', '/v1/__probe', [], [], [], [
        'HTTP_ORIGIN' => 'http://localhost:5173',
        'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
        'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization',
    ])
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
        ->assertHeader('Access-Control-Allow-Credentials', 'true');

    $other = $this->call('OPTIONS', '/v1/__probe', [], [], [], [
        'HTTP_ORIGIN' => 'https://evil.example',
        'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
    ]);
    expect($other->headers->get('Access-Control-Allow-Origin'))->not->toBe('https://evil.example');
});

it('пользователь сериализуется без секретов и с датой в формате Node', function () {
    $user = User::factory()->create(['totp_secret' => 'JBSWY3DPEHPK3PXP']);
    $data = $user->fresh()->toArray();

    expect($data)->not->toHaveKey('password_hash')
        ->and($data)->not->toHaveKey('totp_secret')
        ->and($data['created_at'])->toMatch('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/');
});

it('R8: TOTP-секрет хранится в БД зашифрованным', function () {
    $user = User::factory()->create(['totp_secret' => 'JBSWY3DPEHPK3PXP']);
    $raw = DB::table('users')->where('id', $user->id)->value('totp_secret');

    expect($raw)->not->toBe('JBSWY3DPEHPK3PXP')
        ->and($user->fresh()->totp_secret)->toBe('JBSWY3DPEHPK3PXP');
});

// ---------------------------------------------------------------- исправления по ревью блока 2.0

it('ревью: без токена ответ 401 и для существующего, и для несуществующего id (нет оракула существования)', function () {
    $user = User::factory()->create();

    $this->getJson("/v1/__user/{$user->id}")->assertStatus(401);
    $this->getJson('/v1/__user/00000000-0000-4000-8000-000000000000')->assertStatus(401);
});

it('ревью: студент на маршруте админа получает 403 и для несуществующего id', function () {
    $student = User::factory()->create();

    $this->getJson("/v1/__admin/{$student->id}", bearer($student))->assertStatus(403);
    $this->getJson('/v1/__admin/00000000-0000-4000-8000-000000000000', bearer($student))->assertStatus(403);
    $this->getJson("/v1/__admin/{$student->id}", bearer(User::factory()->admin()->create()))->assertOk();
});

it('ревью: пользователь из токена виден Auth и Gate (для Policy)', function () {
    $admin = User::factory()->admin()->create();
    $this->getJson('/v1/__gate', bearer($admin))->assertExactJson(['authId' => $admin->id, 'allowed' => true]);

    $student = User::factory()->create();
    $this->getJson('/v1/__gate', bearer($student))->assertExactJson(['authId' => $student->id, 'allowed' => false]);
});

it('ревью: строки не обрезаются, а пустые не превращаются в null (как в Node)', function () {
    $this->postJson('/v1/__echo', ['password' => '  pass  ', 'empty' => '', 'nested' => ['x' => ' y ']])
        ->assertExactJson(['body' => ['password' => '  pass  ', 'empty' => '', 'nested' => ['x' => ' y ']]]);
});

it('ревью: тексты фреймворка заменяются русскими (405, 429, отказ Policy)', function () {
    $this->deleteJson('/health')->assertStatus(405)->assertExactJson(['error' => 'Метод не поддерживается']);

    $this->getJson('/v1/__throttled')->assertOk();
    $this->getJson('/v1/__throttled')->assertStatus(429)
        ->assertJsonPath('error', 'Слишком много запросов. Подождите немного.')
        ->assertHeader('Retry-After');

    $this->getJson('/v1/__policy', bearer(User::factory()->create()))
        ->assertStatus(403)->assertExactJson(['error' => 'Недостаточно прав доступа']);
});

it('ревью: тело JSON больше 10 МБ — 413', function () {
    $big = json_encode(['data' => str_repeat('a', LimitJsonBody::MAX_BYTES + 10)]);
    $this->call('POST', '/v1/__echo', [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'], $big)
        ->assertStatus(413)->assertExactJson(['error' => 'Слишком большой запрос']);
});

it('ревью: токен с iat чуть «из будущего» принимается (расхождение часов до 60 с)', function () {
    $user = User::factory()->create();
    $now = time();
    $token = signed(['id' => $user->id, 'iat' => $now + 30, 'exp' => $now + 3600]);

    $this->getJson('/v1/__probe', ['Authorization' => "Bearer {$token}"])->assertOk();
});

it('ревью: миллисекунды сохраняются в БД и отдаются тремя знаками', function () {
    $user = User::factory()->create(['created_at' => Carbon::parse('2026-10-15 12:04:05.123', 'UTC')]);

    expect($user->fresh()->toArray()['created_at'])->toBe('2026-10-15T12:04:05.123Z')
        ->and(json_encode(['at' => Carbon::parse('2026-10-15 12:04:05.987654', 'UTC')]))->toBe('{"at":"2026-10-15T12:04:05.987Z"}');
});

it('ревью: роль, email, пароль и 2FA нельзя присвоить массово', function () {
    $user = new User(['full_name' => 'Анна', 'role' => 'ADMIN', 'is_2fa_enabled' => false, 'password_hash' => 'x', 'email' => 'a@b.c']);

    expect($user->full_name)->toBe('Анна')
        ->and($user->role)->toBe('STUDENT')
        ->and($user->password_hash)->toBeNull()
        ->and($user->email)->toBeNull();
});

it('ревью: /storage раздаёт только свой контроллер с правами, встроенная раздача Laravel выключена', function () {
    $routes = collect(Route::getRoutes()->getRoutes())->filter(fn ($r) => strncmp($r->uri(), 'storage', strlen('storage')) === 0);
    expect($routes)->toHaveCount(1)
        ->and($routes->first()->getActionName())->toBe(App\Http\Controllers\StorageController::class.'@show');
});

// Pest 1 без ->after(): после проверок production возвращаем окружение тестов.
afterEach(fn () => app()->detectEnvironment(fn () => 'testing'));

it('ревью: production не запускается с APP_DEBUG, без APP_KEY или со слабым секретом', function (array $config, string $message) {
    app()->detectEnvironment(fn () => 'production');
    config(array_merge([
        'app.debug' => false,
        'app.key' => 'base64:'.base64_encode(random_bytes(32)),
        'skillup.jwt.secret' => str_repeat('k', 40),
        'skillup.jitsi.app_secret' => str_repeat('j', 40),
        'skillup.captcha.enabled' => true, // в тестах капча выключена (phpunit.xml), в production обязана быть включена
    ], $config));

    $guard = new ReflectionMethod(AppServiceProvider::class, 'guardConfiguration');
    if (PHP_VERSION_ID < 80100) {
        $guard->setAccessible(true);
    }
    expect(fn () => $guard->invoke(new AppServiceProvider(app())))->toThrow(RuntimeException::class, $message);
})->with([
    'APP_DEBUG' => [['app.debug' => true], 'APP_DEBUG'],
    'нет APP_KEY' => [['app.key' => ''], 'APP_KEY'],
    'короткий секрет' => [['skillup.jwt.secret' => 'short'], '32 символов'],
    'учебный секрет из .env.example Node' => [['skillup.jwt.secret' => 'change_me_in_production'], '32 символов'],
    'капча отключена' => [['skillup.captcha.enabled' => false], 'капч'],
    'секрет Jitsi по умолчанию' => [['skillup.jitsi.app_secret' => 'jitsi_secret_key'], 'JITSI_APP_SECRET'],
    'короткий секрет Jitsi' => [['skillup.jitsi.app_secret' => 'short'], 'JITSI_APP_SECRET'],
]);
