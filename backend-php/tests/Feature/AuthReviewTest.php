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
    registerUser(['email' => 'josé@test.local']);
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
