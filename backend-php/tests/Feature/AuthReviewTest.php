<?php

use App\Models\User;
use App\Services\Totp;
use Illuminate\Support\Facades\Cache;

/*
 * Блок 2.2: исправления по независимому ревью (безопасность и паритет с Node).
 * Хелперы registerUser, tokenHeader, enableTwoFactor — в AuthTest.php.
 */

it('повторный enable при включённой 2FA и верном коде — 200, как в Node', function () {
    $u = registerUser();
    $secret = enableTwoFactor($u['token']);
    Cache::flush();
    $this->postJson('/v1/auth/2fa/enable', ['code' => app(Totp::class)->now($secret)], tokenHeader($u['token']))->assertOk();
});

it('поля читаются только из JSON: строка запроса и form-тело игнорируются', function () {
    $u = registerUser();
    $this->postJson("/v1/auth/login?email={$u['email']}&password=secret123", [])->assertStatus(400);
    $this->post('/v1/auth/register', ['email' => 'f@test.local', 'password' => 'secret123', 'fullName' => 'Ф'], ['Accept' => 'application/json'])->assertStatus(400);
    $this->patchJson('/v1/auth/me?fullName=Query', [], tokenHeader($u['token']))->assertStatus(400);
});

it('пароль с NUL — 400 при регистрации и смене пароля, при входе не подходит', function () {
    $this->postJson('/v1/auth/register', ['email' => 'n@test.local', 'password' => "abcdef\0ghi", 'fullName' => 'Н'])->assertStatus(400);
    $u = registerUser();
    $this->postJson('/v1/auth/change-password', ['currentPassword' => 'secret123', 'newPassword' => "abcdef\0ghi"], tokenHeader($u['token']))->assertStatus(400);
    $this->postJson('/v1/auth/login', ['email' => $u['email'], 'password' => "secret123\0junk"])->assertStatus(401);
});

it('слишком длинные и нестроковые значения — 400, а не 500', function () {
    $long = str_repeat('я', 300);
    $this->postJson('/v1/auth/register', ['email' => "{$long}@test.local", 'password' => 'secret123', 'fullName' => 'Д'])->assertStatus(400);
    $this->postJson('/v1/auth/register', ['email' => 'l@test.local', 'password' => 'secret123', 'fullName' => $long])->assertStatus(400);
    $this->postJson('/v1/auth/login', ['email' => ['a'], 'password' => 'x'])->assertStatus(400);
    $u = registerUser();
    $this->patchJson('/v1/auth/me', ['fullName' => $long], tokenHeader($u['token']))->assertStatus(400);
});

it('вход только по точному адресу: «jose» не открывает «josé», невидимые символы тоже', function () {
    // Такие адреса при регистрации теперь отклоняются (только ASCII), но учётные записи с ними могли быть созданы раньше: вход остаётся точным.
    \App\Models\User::factory()->create(['email' => 'josé@test.local', 'password_hash' => \App\Support\Passwords::hash('secret123')]);
    $this->postJson('/v1/auth/login', ['email' => 'jose@test.local', 'password' => 'secret123'])->assertStatus(401);
    $this->postJson('/v1/auth/login', ['email' => "josé\u{200B}@test.local", 'password' => 'secret123'])->assertStatus(401);
    $this->postJson('/v1/auth/login', ['email' => 'JOSÉ@test.local', 'password' => 'secret123'])->assertOk();
});

it('R11: лимит входа не обходится вариантами написания того же адреса', function () {
    $u = registerUser();
    $variants = [$u['email'], strtoupper($u['email']), str_replace('@', "\u{200B}@", $u['email'])];
    $codes = [];
    for ($i = 0; $i < 8; $i++) {
        $codes[] = test()->postJson('/v1/auth/login', ['email' => $variants[$i % 3], 'password' => 'wrong'])->status();
    }
    expect($codes)->toContain(429);
});

it('ФИО: Unicode-пробелы по краям обрезаются, как String.trim в JS', function () {
    $u = registerUser();
    $this->patchJson('/v1/auth/me', ['fullName' => "\u{00A0}Имя\u{FEFF}"], tokenHeader($u['token']))->assertOk()->assertJsonPath('fullName', 'Имя');
    $this->patchJson('/v1/auth/me', ['fullName' => "\u{00A0}"], tokenHeader($u['token']))->assertStatus(400);
});

it('пароль из пробелов допустим, как в Node', function () {
    $this->postJson('/v1/auth/register', ['email' => 'sp@test.local', 'password' => '      ', 'fullName' => 'П'])->assertOk();
    $this->postJson('/v1/auth/login', ['email' => 'sp@test.local', 'password' => '      '])->assertOk();
});

// ---------------------------------------------------------------- находки тестировщиков (23.10.2026)

it('регистрация: формат почты, управляющие и невидимые символы, длина пароля в байтах (bcrypt учитывает только 72)', function () {
    // Лимит регистрации (10 в минуту с одного адреса) здесь не предмет проверки: сбрасываем его перед каждым запросом.
    $reg = function (array $over = []) {
        Cache::flush(); // лимитер хранится в кэше

        return test()->postJson('/v1/auth/register', $over + ['email' => 'ok'.bin2hex(random_bytes(3)).'@test.local', 'password' => 'secret123', 'fullName' => 'Имя']);
    };

    foreach (['nomail', 'a@b', '@test.local', 'a b@test.local', "x\0y@test.local", "zw\u{200B}@test.local", 'кириллица@test.local'] as $bad) {
        $reg(['email' => $bad])->assertStatus(400)->assertExactJson(['error' => 'Некорректный адрес почты']);
    }
    foreach (["A\0B", "Имя\u{200B}Двойник", "Строка\nвторая"] as $name) {
        $reg(['fullName' => $name])->assertStatus(400)->assertExactJson(['error' => 'ФИО содержит недопустимый символ']);
    }
    // 72 байта можно, 73 нельзя; кириллица — по два байта: 36 букв можно, 37 нельзя.
    $reg(['password' => str_repeat('b', 72)])->assertOk();
    $reg(['password' => str_repeat('b', 73)])->assertStatus(400);
    $reg(['password' => str_repeat('я', 36)])->assertOk();
    $reg(['password' => str_repeat('я', 37)])->assertStatus(400);
    expect(\App\Models\User::query()->where('email', 'like', 'nomail%')->count())->toBe(0);
});

it('смена пароля и имя профиля: те же правила (72 байта, невидимые символы)', function () {
    $u = registerUser();
    $h = tokenHeader($u['token']);
    $this->postJson('/v1/auth/change-password', ['oldPassword' => 'secret123', 'newPassword' => str_repeat('n', 73)], $h)->assertStatus(400);
    $this->patchJson('/v1/auth/me', ['fullName' => "Имя\u{200B}Х"], $h)->assertStatus(400);
    $this->patchJson('/v1/auth/me', ['fullName' => "Ни\0кто"], $h)->assertStatus(400);
    $this->patchJson('/v1/auth/me', ['fullName' => "\u{00A0}Нормальное имя "], $h)->assertOk()->assertJsonPath('fullName', 'Нормальное имя');
});

it('создание пользователя админом: те же проверки почты, имени и пароля, что при регистрации', function () {
    $admin = \App\Models\User::factory()->admin()->create();
    $post = fn (array $over) => test()->postJson('/v1/admin/users', $over + ['email' => 'adm'.bin2hex(random_bytes(3)).'@test.local', 'password' => 'secret123', 'fullName' => 'Имя'], bearer($admin));
    $post(['email' => 'not-an-email'])->assertStatus(400)->assertExactJson(['error' => 'Некорректный адрес почты']);
    $post(['fullName' => "A\0B"])->assertStatus(400);
    $post(['password' => str_repeat('p', 73)])->assertStatus(400);
    $post([])->assertOk();
    expect(\App\Models\User::query()->where('email', 'not-an-email')->exists())->toBeFalse();
});
