<?php

use App\Models\AuditLog;
use App\Models\User;
use App\Services\Totp;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\Hs256 as JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/*
 * Блок 2.2: /v1/auth/*. Перенос backend/tests/auth.test.ts + осознанные отличия из docs/PHP_DESIGN.md.
 */

function registerUser(array $over = []): array
{
    $email = $over['email'] ?? 'u'.bin2hex(random_bytes(4)).'@test.local';
    $res = test()->postJson('/v1/auth/register', array_merge(['email' => $email, 'password' => 'secret123', 'fullName' => 'Тест Тестов'], $over));
    $res->assertOk();

    return ['email' => $email, 'id' => $res->json('user.id'), 'token' => $res->json('token')];
}

function tokenHeader(string $token): array
{
    return ['Authorization' => "Bearer {$token}"];
}

function enableTwoFactor(string $token): string
{
    $secret = test()->postJson('/v1/auth/2fa/setup', [], tokenHeader($token))->assertOk()->json('secret');
    test()->postJson('/v1/auth/2fa/enable', ['code' => app(Totp::class)->now($secret)], tokenHeader($token))->assertOk();

    return $secret;
}

// ---------------------------------------------------------------- как в Node

it('регистрация создаёт студента и выдаёт токен', function () {
    $u = registerUser();
    $this->getJson('/v1/auth/me', tokenHeader($u['token']))
        ->assertOk()
        ->assertJsonPath('role', 'STUDENT')
        ->assertJsonPath('email', $u['email'])
        ->assertJsonStructure(['id', 'email', 'fullName', 'role', 'is2faEnabled', 'createdAt']);
});

it('ответ регистрации и входа — {token, user: {id, email, fullName, role, is2faEnabled}}', function () {
    $res = $this->postJson('/v1/auth/register', ['email' => 'shape@test.local', 'password' => 'secret123', 'fullName' => 'Форма']);
    expect(array_keys($res->json()))->toBe(['token', 'user'])
        ->and(array_keys($res->json('user')))->toBe(['id', 'email', 'fullName', 'role', 'is2faEnabled']);

    $login = $this->postJson('/v1/auth/login', ['email' => 'shape@test.local', 'password' => 'secret123']);
    expect(array_keys($login->json()))->toBe(['token', 'user']);
});

it('роль ADMIN при регистрации игнорируется', function () {
    $this->postJson('/v1/auth/register', ['email' => 'admin-attempt@test.local', 'password' => 'secret123', 'fullName' => 'Хакер', 'role' => 'ADMIN'])
        ->assertOk()->assertJsonPath('user.role', 'STUDENT');
});

it('дубликат email — 409, неполные поля — 400', function () {
    $u = registerUser();
    $this->postJson('/v1/auth/register', ['email' => $u['email'], 'password' => 'secret123', 'fullName' => 'Дубль'])
        ->assertStatus(409)->assertExactJson(['error' => 'Email уже зарегистрирован']);
    $this->postJson('/v1/auth/register', ['email' => 'x@test.local'])
        ->assertStatus(400)->assertExactJson(['error' => 'Заполните все поля']);
});

it('вход: успех — токен и пользователь; неверный пароль и неизвестный email — 401 с одним текстом', function () {
    $u = registerUser();
    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])
        ->assertOk()->assertJsonPath('user.id', $u['id'])->assertJsonStructure(['token']);
    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'wrong-pass'])
        ->assertStatus(401)->assertExactJson(['error' => 'Неверный email или пароль']);
    $this->postJson('/v1/auth/login', ['email' => 'nope@test.local', 'password' => 'secret123'])
        ->assertStatus(401)->assertExactJson(['error' => 'Неверный email или пароль']);
});

it('успешный вход пишет журнал и отмечает день активности, как Node', function () {
    $u = registerUser();
    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->assertOk();

    $log = AuditLog::query()->where('user_id', $u['id'])->latest('created_at')->first();
    expect($log->action)->toBe('Вход: STUDENT, пароль')
        ->and($log->actor)->toBe('Тест Тестов')
        ->and(DB::table('activity_days')->where('user_id', $u['id'])->count())->toBe(1);

    // Повторный вход в тот же день не создаёт второй день.
    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->assertOk();
    expect(DB::table('activity_days')->where('user_id', $u['id'])->count())->toBe(1);
});

it('защищённые маршруты: без токена 401, битый токен 403, роль из БД', function () {
    $this->getJson('/v1/auth/me')->assertStatus(401);
    $this->getJson('/v1/auth/me', tokenHeader('not-a-jwt'))->assertStatus(403);

    $u = registerUser();
    $now = time();
    $forged = JWT::encode(['id' => $u['id'], 'role' => 'ADMIN', 'iat' => $now, 'exp' => $now + 60], config('skillup.jwt.secret'), 'HS256');
    $this->getJson('/v1/auth/me', tokenHeader($forged))->assertOk()->assertJsonPath('role', 'STUDENT');
    $this->getJson('/v1/admin/users', tokenHeader($forged))->assertStatus(403);
});

it('PATCH /auth/me меняет ФИО (с обрезкой пробелов) и отклоняет пустое', function () {
    $u = registerUser();
    $this->patchJson('/v1/auth/me', ['fullName' => '  Новое Имя  '], tokenHeader($u['token']))->assertOk()->assertJsonPath('fullName', 'Новое Имя');
    $this->patchJson('/v1/auth/me', ['fullName' => '   '], tokenHeader($u['token']))->assertStatus(400)->assertExactJson(['error' => 'Укажите ФИО']);
});

it('смена пароля: короткий и неверный текущий — 400; после смены работает только новый', function () {
    $u = registerUser();
    $this->postJson('/v1/auth/change-password', ['currentPassword' => 'secret123', 'newPassword' => '123'], tokenHeader($u['token']))
        ->assertStatus(400)->assertExactJson(['error' => 'Новый пароль должен быть не короче 6 символов']);
    $this->postJson('/v1/auth/change-password', ['currentPassword' => 'bad', 'newPassword' => 'newpass123'], tokenHeader($u['token']))
        ->assertStatus(400)->assertExactJson(['error' => 'Неверный текущий пароль']);
    $this->postJson('/v1/auth/change-password', ['currentPassword' => 'secret123', 'newPassword' => 'newpass123'], tokenHeader($u['token']))
        ->assertOk()->assertExactJson(['ok' => true]);

    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->assertStatus(401);
    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'newpass123'])->assertOk();
});

it('2FA: полный цикл setup → enable → вход с кодом', function () {
    $u = registerUser();
    $setup = $this->postJson('/v1/auth/2fa/setup', [], tokenHeader($u['token']))->assertOk();
    expect($setup->json('qr'))->toStartWith('data:image/png;base64,')
        ->and($setup->json('secret'))->toMatch('/^[A-Z2-7]{40,}$/');
    $secret = $setup->json('secret');

    $this->postJson('/v1/auth/2fa/enable', ['code' => '000000'], tokenHeader($u['token']))->assertStatus(400)->assertExactJson(['error' => 'Неверный код 2FA']);
    $this->postJson('/v1/auth/2fa/enable', ['code' => app(Totp::class)->now($secret)], tokenHeader($u['token']))->assertOk()->assertExactJson(['ok' => true]);

    $login = $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->assertOk();
    expect($login->json('requires2fa'))->toBeTrue()->and($login->json('token'))->toBeNull();

    Cache::flush();
    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $login->json('pendingToken'), 'code' => app(Totp::class)->now($secret)])
        ->assertOk()->assertJsonPath('user.id', $u['id'])->assertJsonStructure(['token']);
    expect(AuditLog::query()->where('user_id', $u['id'])->where('action', 'Вход: STUDENT, 2FA пройдена')->exists())->toBeTrue();
});

it('verify-login: неверный код 400, мусор вместо токена 403, обычный токен вместо промежуточного 400', function () {
    $u = registerUser();
    enableTwoFactor($u['token']);
    $pending = $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->json('pendingToken');

    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $pending, 'code' => '111111'])->assertStatus(400)->assertExactJson(['error' => 'Неверный код 2FA']);
    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => 'garbage', 'code' => '111111'])->assertStatus(403)->assertExactJson(['error' => 'Сессия 2FA истекла']);
    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $u['token'], 'code' => '111111'])->assertStatus(400)->assertExactJson(['error' => 'Неверный этап входа']);
});

it('2FA: код из приложения, настроенного на Node (base32 speakeasy), подходит', function () {
    $user = User::factory()->create(['is_2fa_enabled' => true]);
    $user->forceFill(['totp_secret' => 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'])->save(); // формат secret.base32 из speakeasy
    $pending = app(JwtTokens::class)->issuePending($user);

    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $pending, 'code' => app(Totp::class)->now('JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP')])->assertOk();
});

it('пароль, захэшированный bcryptjs в Node, принимается при входе', function () {
    $user = User::factory()->create(['email' => 'node@test.local']);
    $user->forceFill(['password_hash' => '$2a$04$u6fR4ihUL2EQGxIRzVFOyOsuDF6vTtME5jF77T6jM11/AsFLqBrvC'])->save();

    $this->postJson('/v1/auth/login', ['email' => 'node@test.local', 'password' => 'password123'])->assertOk();
});

// ---------------------------------------------------------------- осознанные отличия

it('R1: промежуточный токен 2FA не открывает /auth/me', function () {
    $u = registerUser();
    enableTwoFactor($u['token']);
    $pending = $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->json('pendingToken');

    $this->getJson('/v1/auth/me', tokenHeader($pending))->assertStatus(403);
});

it('R2: повторная настройка 2FA не отключает её и не меняет секрет до подтверждения кодом', function () {
    $u = registerUser();
    $oldSecret = enableTwoFactor($u['token']);

    $newSecret = $this->postJson('/v1/auth/2fa/setup', [], tokenHeader($u['token']))->json('secret');
    expect($newSecret)->not->toBe($oldSecret);

    // 2FA по-прежнему включена, вход требует кода, и старый код работает.
    expect(User::find($u['id'])->is_2fa_enabled)->toBeTrue();
    $pending = $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->json('pendingToken');
    expect($pending)->not->toBeNull();
    // Код текущего шага старого секрета уже потрачен при включении 2FA (коды одноразовые), поэтому берутся коды соседних шагов
    // (допуск ±1 шаг). Кэш не сбрасывается: в нём лежит ожидающий новый секрет.
    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $pending, 'code' => app(\App\Services\Totp::class)->codeAt($oldSecret, time() + 30)])->assertOk();

    // Один токен подмену не делает: нужен и код текущего секрета (иначе утёкший токен запирает владельца).
    $this->postJson('/v1/auth/2fa/enable', ['code' => app(Totp::class)->now($newSecret)], tokenHeader($u['token']))->assertStatus(400);
    expect(User::find($u['id'])->totp_secret)->toBe($oldSecret);
    $this->postJson('/v1/auth/2fa/enable', ['code' => app(Totp::class)->now($newSecret), 'currentCode' => '000000'], tokenHeader($u['token']))->assertStatus(400);

    // С кодом текущего секрета и кодом нового действует новый секрет (код предыдущего шага: текущий и следующий уже потрачены).
    $this->postJson('/v1/auth/2fa/enable', ['code' => app(Totp::class)->now($newSecret), 'currentCode' => app(\App\Services\Totp::class)->codeAt($oldSecret, time() - 30)], tokenHeader($u['token']))->assertOk();
    expect(User::find($u['id'])->totp_secret)->toBe($newSecret);
});

it('enable без настройки — 400 «Сначала настройте 2FA»; секрет хранится зашифрованным', function () {
    $u = registerUser();
    $this->postJson('/v1/auth/2fa/enable', ['code' => '123456'], tokenHeader($u['token']))->assertStatus(400)->assertExactJson(['error' => 'Сначала настройте 2FA']);

    $secret = enableTwoFactor($u['token']);
    expect(DB::table('users')->where('id', $u['id'])->value('totp_secret'))->not->toBe($secret);
});

it('D3: email без учёта регистра — при регистрации и входе', function () {
    $this->postJson('/v1/auth/register', ['email' => '  Maria.S@SkillUp.RU ', 'password' => 'secret123', 'fullName' => 'Мария'])
        ->assertOk()->assertJsonPath('user.email', 'maria.s@skillup.ru');
    $this->postJson('/v1/auth/login', ['email' => 'MARIA.S@skillup.ru', 'password' => 'secret123'])->assertOk();
    $this->postJson('/v1/auth/register', ['email' => 'maria.s@skillup.ru', 'password' => 'secret123', 'fullName' => 'Дубль'])->assertStatus(409);
});

it('D7: регистрация с ролью TEACHER создаёт студента', function () {
    $this->postJson('/v1/auth/register', ['email' => 'teacher-attempt@test.local', 'password' => 'secret123', 'fullName' => 'Учитель', 'role' => 'TEACHER'])
        ->assertOk()->assertJsonPath('user.role', 'STUDENT');
});

it('пароль при регистрации не короче 6 символов (длина как в JS, в единицах UTF-16)', function () {
    $this->postJson('/v1/auth/register', ['email' => 'short@test.local', 'password' => '12345', 'fullName' => 'К'])
        ->assertStatus(400)->assertExactJson(['error' => 'Пароль должен быть не короче 6 символов']);
    // Три эмодзи — это 6 единиц UTF-16, как '😀😀😀'.length === 6 в JS.
    expect(Passwords::length('😀😀😀'))->toBe(6);
    $this->postJson('/v1/auth/register', ['email' => 'emoji@test.local', 'password' => '😀😀😀', 'fullName' => 'Э'])->assertOk();
});

it('вход без полей — 400, а не зависший запрос', function () {
    $this->postJson('/v1/auth/login', [])->assertStatus(400)->assertExactJson(['error' => 'Заполните все поля']);
});

it('R11: шестая неудачная попытка входа за минуту — 429 с русским текстом', function () {
    $u = registerUser();
    foreach (range(1, 5) as $_) {
        $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'wrong'])->assertStatus(401);
    }
    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])
        ->assertStatus(429)
        ->assertJsonPath('error', 'Слишком много запросов. Подождите немного.')
        ->assertHeader('Retry-After');
    // Другой адрес с того же IP не заблокирован.
    $other = registerUser();
    $this->postJson('/v1/auth/login', ['email' => $other['email'], 'password' => 'secret123'])->assertOk();
});

it('R11: подбор кода 2FA ограничен', function () {
    $u = registerUser();
    enableTwoFactor($u['token']);
    $pending = $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->json('pendingToken');

    foreach (range(1, 5) as $_) {
        $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $pending, 'code' => '000000']);
    }
    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $pending, 'code' => '000000'])->assertStatus(429);
});

it('ревью: код TOTP одноразовый — повтор того же кода при входе отклоняется 400, следующий шаг проходит', function () {
    $u = registerUser();
    $secret = enableTwoFactor($u['token']);
    Cache::flush();
    $first = $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->assertOk()->json('pendingToken');
    $second = $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => 'secret123'])->assertOk()->json('pendingToken');

    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $first, 'code' => app(Totp::class)->now($secret)])->assertOk();
    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $second, 'code' => app(Totp::class)->now($secret)])->assertStatus(400);

    // Totp берёт время из time(), а travel() двигает только Carbon, поэтому код следующего шага (+30 с) считаем явно.
    $this->travel(31)->seconds();
    $next = app(\App\Services\Totp::class)->codeAt($secret, time() + 30);
    $this->postJson('/v1/auth/2fa/verify-login', ['pendingToken' => $second, 'code' => $next])->assertOk();
});
