<?php

use App\Models\AuditLog;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

/*
 * Блок 2.2: /v1/admin/*. Перенос backend/tests/admin.test.ts.
 */

it('раздел недоступен без токена и не-админам', function () {
    $student = User::factory()->create();
    $this->getJson('/v1/admin/users')->assertStatus(401);
    $this->getJson('/v1/admin/users', bearer($student))->assertStatus(403);
    $this->getJson('/v1/admin/users', bearer(User::factory()->teacher()->create()))->assertStatus(403);
    // Неизвестный путь в разделе тоже сначала проверяет права.
    $this->getJson('/v1/admin/nope', bearer($student))->assertStatus(404);
});

it('администратор видит всех пользователей по дате регистрации с числом записей на курсы', function () {
    $admin = User::factory()->admin()->create(['created_at' => now()->subDay()]);
    $student = User::factory()->create();
    $course = (new Course)->forceFill(['title' => 'К', 'teacher_id' => $admin->id]);
    $course->save();
    (new Enrollment)->forceFill(['user_id' => $student->id, 'course_id' => $course->id])->save();

    $res = $this->getJson('/v1/admin/users', bearer($admin))->assertOk();
    expect($res->json('0.id'))->toBe($admin->id)
        ->and(array_keys($res->json('0')))->toBe(['id', 'email', 'fullName', 'role', 'is2faEnabled', 'createdAt', 'coursesCount'])
        ->and(collect($res->json())->firstWhere('id', $student->id)['coursesCount'])->toBe(1);
    expect(json_encode($res->json()))->not->toContain('password')->not->toContain('totp');
});

it('администратор создаёт пользователя и меняет его роль; всё попадает в журнал', function () {
    $admin = User::factory()->admin()->create();

    $created = $this->postJson('/v1/admin/users', ['email' => 'New.Student@Test.Local', 'password' => 'secret123', 'fullName' => '  Новый Студент ', 'role' => 'STUDENT'], bearer($admin))
        ->assertOk()->assertJsonPath('role', 'STUDENT')->assertJsonPath('email', 'new.student@test.local')->assertJsonPath('fullName', 'Новый Студент');
    $this->patchJson("/v1/admin/users/{$created->json('id')}/role", ['role' => 'TEACHER'], bearer($admin))
        ->assertOk()->assertJsonPath('role', 'TEACHER');

    $actions = AuditLog::query()->where('user_id', $admin->id)->pluck('action')->all();
    expect($actions)->toContain('Создан пользователь Новый Студент, роль: STUDENT')
        ->and($actions)->toContain('Роль изменена: Новый Студент → TEACHER')
        ->and(AuditLog::query()->where('user_id', $admin->id)->value('actor'))->toBe('Администратор');
});

it('неизвестная роль отклоняется и при создании, и при смене (400); без роли — студент', function () {
    $admin = User::factory()->admin()->create();
    // Раньше при создании неизвестная роль молча становилась STUDENT (находка тестировщика): теперь 400, как при смене.
    $this->postJson('/v1/admin/users', ['email' => 'g@test.local', 'password' => 'secret123', 'fullName' => 'Г', 'role' => 'GOD'], bearer($admin))
        ->assertStatus(400)->assertExactJson(['error' => 'Неизвестная роль']);
    $this->postJson('/v1/admin/users', ['email' => 'g2@test.local', 'password' => 'secret123', 'fullName' => 'Г', 'role' => 'teacher'], bearer($admin))->assertStatus(400);
    expect(User::query()->whereIn('email', ['g@test.local', 'g2@test.local'])->count())->toBe(0);
    $this->postJson('/v1/admin/users', ['email' => 't@test.local', 'password' => 'secret123', 'fullName' => 'Т', 'role' => 'TEACHER'], bearer($admin))->assertOk()->assertJsonPath('role', 'TEACHER');
    $id = $this->postJson('/v1/admin/users', ['email' => 'r@test.local', 'password' => 'secret123', 'fullName' => 'Р'], bearer($admin))
        ->assertOk()->assertJsonPath('role', 'STUDENT')->json('id');
    $this->patchJson("/v1/admin/users/{$id}/role", ['role' => 'GOD'], bearer($admin))->assertStatus(400)->assertExactJson(['error' => 'Неизвестная роль']);
    // Порядок проверок как в Node: сначала роль, потом существование пользователя.
    $this->patchJson('/v1/admin/users/not-a-uuid/role', ['role' => 'GOD'], bearer($admin))->assertStatus(400);
    $this->patchJson('/v1/admin/users/not-a-uuid/role', ['role' => 'TEACHER'], bearer($admin))->assertStatus(404)->assertExactJson(['error' => 'Пользователь не найден']);
});

it('нельзя понизить собственную роль администратора', function () {
    $admin = User::factory()->admin()->create();
    $this->patchJson("/v1/admin/users/{$admin->id}/role", ['role' => 'STUDENT'], bearer($admin))
        ->assertStatus(400)->assertExactJson(['error' => 'Нельзя изменить собственную роль администратора']);
});

it('создание: занятый email (без учёта регистра) — 409, короткий пароль — 400, без полей — 400', function () {
    $admin = User::factory()->admin()->create();
    $existing = User::factory()->create(['email' => 'taken@test.local']);

    $this->postJson('/v1/admin/users', ['email' => 'TAKEN@test.local', 'password' => 'secret123', 'fullName' => 'Дубль'], bearer($admin))
        ->assertStatus(409)->assertExactJson(['error' => 'Email уже зарегистрирован']);
    $this->postJson('/v1/admin/users', ['email' => 'short@test.local', 'password' => '123', 'fullName' => 'Короткий'], bearer($admin))
        ->assertStatus(400)->assertExactJson(['error' => 'Пароль должен быть не короче 6 символов']);
    $this->postJson('/v1/admin/users', ['email' => 'x@test.local'], bearer($admin))
        ->assertStatus(400)->assertExactJson(['error' => 'Заполните email, пароль и ФИО']);
});

it('переключение 2FA: true включает, false выключает, любой другой тип — 400 и ничего не меняется; журнал пишется', function () {
    $admin = User::factory()->admin()->create();
    $target = User::factory()->create(['full_name' => 'Цель', 'totp_secret' => 'JBSWY3DPEHPK3PXP']);

    $this->patchJson("/v1/admin/users/{$target->id}/2fa", ['enabled' => true], bearer($admin))->assertOk()->assertJsonPath('is2faEnabled', true);
    // Раньше строка «true», число и пустое тело молча отключали 2FA и стирали секрет (находка тестировщика).
    foreach (['true', 1, null, 'on'] as $bad) {
        $this->patchJson("/v1/admin/users/{$target->id}/2fa", ['enabled' => $bad], bearer($admin))->assertStatus(400);
    }
    $this->patchJson("/v1/admin/users/{$target->id}/2fa", [], bearer($admin))->assertStatus(400);
    expect($target->fresh())->is_2fa_enabled->toBeTrue()->totp_secret->not->toBeNull();
    $this->patchJson("/v1/admin/users/{$target->id}/2fa", ['enabled' => false], bearer($admin))->assertOk()->assertJsonPath('is2faEnabled', false);
    expect($target->fresh()->totp_secret)->toBeNull();
    $this->patchJson('/v1/admin/users/00000000-0000-4000-8000-000000000000/2fa', ['enabled' => true], bearer($admin))->assertStatus(404);
    // Включить 2FA можно только тем, у кого уже есть секрет.
    $noSecret = User::factory()->create(['full_name' => 'Без секрета']);
    $this->patchJson("/v1/admin/users/{$noSecret->id}/2fa", ['enabled' => true], bearer($admin))->assertStatus(400);
    expect($noSecret->fresh()->is_2fa_enabled)->toBeFalse();

    expect(AuditLog::query()->pluck('action')->all())->toContain('2FA включена: Цель')->toContain('2FA отключена: Цель');
});

it('журнал: последние 30 записей, новые первыми, с временем ЧЧ:ММ', function () {
    $admin = User::factory()->admin()->create();
    foreach (range(1, 35) as $i) {
        (new AuditLog)->forceFill(['user_id' => $admin->id, 'actor' => 'Администратор', 'action' => "Действие {$i}", 'created_at' => now()->subMinutes(40 - $i)])->save();
    }

    $res = $this->getJson('/v1/admin/audit', bearer($admin))->assertOk();
    expect($res->json())->toHaveCount(30)
        ->and($res->json('0.action'))->toBe('Действие 35')
        ->and(array_keys($res->json('0')))->toBe(['id', 'actor', 'userId', 'action', 'at', 'time'])
        ->and($res->json('0.time'))->toMatch('/^\d\d:\d\d$/')
        ->and($res->json('0.at'))->toMatch('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/');
});
