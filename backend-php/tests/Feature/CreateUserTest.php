<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;

// Создание пользователя из консоли: первый администратор на чистой установке (в production сид не работает).

it('создаёт администратора: роль и хэш пароля записаны, вход по паролю работает', function () {
    $this->artisan('skillup:create-user', ['email' => '  Boss@Example.COM ', 'name' => 'Анна Иванова', '--role' => 'admin', '--password' => 'очень-длинный-пароль'])
        ->expectsOutputToContain('Создан: boss@example.com (ADMIN)')
        ->assertExitCode(0);

    $user = User::query()->where('email', 'boss@example.com')->first();
    expect($user)->not->toBeNull()->and($user->role)->toBe('ADMIN')->and($user->full_name)->toBe('Анна Иванова')
        ->and($user->password_hash)->not->toContain('очень-длинный-пароль');
    $this->postJson('/v1/auth/login', ['email' => 'boss@example.com', 'password' => 'очень-длинный-пароль'])->assertOk()->assertJsonPath('user.role', 'ADMIN');
});

it('без пароля и без терминала пароль генерируется и показывается один раз, он рабочий', function () {
    expect(Artisan::call('skillup:create-user', ['email' => 'gen@example.com', 'name' => 'Пётр', '--role' => 'TEACHER', '--no-interaction' => true]))->toBe(0);
    preg_match('/сохраните его\): (\S+)/u', Artisan::output(), $m);
    expect($m[1] ?? '')->toHaveLength(18);
    $this->postJson('/v1/auth/login', ['email' => 'gen@example.com', 'password' => $m[1]])->assertOk()->assertJsonPath('user.role', 'TEACHER');
});

it('отказывает: чужая роль, плохая почта, пустое имя, короткий пароль сотрудника, повтор почты; существующих не меняет', function () {
    $run = fn (array $args) => Artisan::call('skillup:create-user', $args);
    expect($run(['email' => 'a@example.com', 'name' => 'А', '--role' => 'SUPER', '--password' => 'длинный-пароль-1']))->toBe(1);
    expect($run(['email' => 'не-почта', 'name' => 'А', '--password' => 'длинный-пароль-1']))->toBe(1);
    expect($run(['email' => 'b@example.com', 'name' => '   ', '--password' => 'длинный-пароль-1']))->toBe(1);
    expect($run(['email' => 'c@example.com', 'name' => 'С', '--role' => 'ADMIN', '--password' => 'коротко1']))->toBe(1); // 8 < 10
    expect($run(['email' => 'd@example.com', 'name' => 'Д', '--role' => 'TEACHER', '--password' => "с\0нулём-пароль"]))->toBe(1);
    expect(User::query()->whereIn('email', ['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com', 'не-почта'])->count())->toBe(0);

    $existing = User::factory()->create(['email' => 'busy@example.com', 'role' => 'STUDENT']);
    $hash = $existing->password_hash;
    expect($run(['email' => 'BUSY@example.com', 'name' => 'Другой', '--role' => 'ADMIN', '--password' => 'длинный-пароль-1']))->toBe(1);
    $existing->refresh();
    expect($existing->role)->toBe('STUDENT')->and($existing->password_hash)->toBe($hash);
});

it('студенту достаточно шести символов, сотруднику нужно десять', function () {
    expect(Artisan::call('skillup:create-user', ['email' => 's@example.com', 'name' => 'Студент', '--role' => 'STUDENT', '--password' => 'abc123']))->toBe(0);
    expect(Artisan::call('skillup:create-user', ['email' => 't@example.com', 'name' => 'Учитель', '--role' => 'TEACHER', '--password' => 'abc123']))->toBe(1);
});
