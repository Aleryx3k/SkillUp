<?php

use App\Jobs\SendCourseNotification;
use App\Models\Certificate;
use App\Models\Notification;
use App\Models\User;
use App\Services\Xp;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

/*
 * Решения владельца по итогам опросника (блок 2.11): сертификат со снимком ФИО и названия, ФИО в рейтинге,
 * рассылки в очередь. Остальные решения (форум, попытки, 2FA, TOTP, гости, посещаемость) — в своих тестовых файлах.
 * Хелперы finishedCourse, makeCourseWithLessons, enrollUser — в CertificatesTest.php и CoursesTest.php.
 */

beforeEach(fn () => Storage::fake('skillup'));

it('сертификат запоминает ФИО и название курса: проверка по коду после переименования показывает напечатанное в PDF', function () {
    [, $course, $student] = finishedCourse('Анна Иванова', 'Основы веб-дизайна');
    $issued = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->assertOk();
    $code = $issued->json('certificateCode');
    // Снимок не попадает в ответ выдачи: форма как в Node.
    expect($issued->json())->not->toHaveKeys(['studentName', 'courseTitle', 'student_name', 'course_title']);

    $student->forceFill(['full_name' => 'Анна Петрова'])->save();
    $course->forceFill(['title' => 'Другое название'])->save();

    $this->getJson("/v1/certificates/verify/{$code}")->assertOk()
        ->assertJsonPath('student', 'Анна Иванова')->assertJsonPath('course', 'Основы веб-дизайна')->assertJsonPath('valid', true);
});

it('сертификат без снимка (выдан до миграции) показывает текущие ФИО и название', function () {
    [, $course, $student] = finishedCourse('Пётр Сидоров', 'Старый курс');
    $code = $this->postJson("/v1/courses/{$course->id}/certificate", [], bearer($student))->json('certificateCode');
    DB::table('certificates')->where('certificate_code', $code)->update(['student_name' => null, 'course_title' => null]);
    $student->forceFill(['full_name' => 'Пётр Новиков'])->save();

    $this->getJson("/v1/certificates/verify/{$code}")->assertOk()->assertJsonPath('student', 'Пётр Новиков')->assertJsonPath('course', 'Старый курс');
    expect(Certificate::query()->where('certificate_code', $code)->count())->toBe(1);
});

it('рейтинг: студент без ника в общей таблице — имя и инициал фамилии, полное ФИО никому не показывается', function () {
    $viewer = User::factory()->create(['full_name' => 'Зритель Тестовый']);
    User::factory()->create(['full_name' => 'Мария Студентова', 'nick' => null]);
    User::factory()->create(['full_name' => 'Иван Сергеевич Петров', 'nick' => '']);
    User::factory()->create(['full_name' => 'Мононим', 'nick' => null]);
    User::factory()->create(['full_name' => 'Олег Секретов', 'nick' => 'orel']);

    $res = $this->getJson('/v1/rating', bearer($viewer))->assertOk();
    $names = collect($res->json('rows'))->pluck('name');

    expect($names)->toContain('Мария С.')->toContain('Иван С.')->toContain('Мононим')->toContain('orel')->toContain('Зритель Т.')
        ->and($res->getContent())->not->toContain('Студентова')->not->toContain('Секретов')->not->toContain('Петров');
});

it('публичное имя: пробелы, регистр инициала, пустая строка', function () {
    expect(Xp::publicName('  анна   иванова '))->toBe('анна И.')->and(Xp::publicName('Ёлка'))->toBe('Ёлка')->and(Xp::publicName('   '))->toBe('Студент')
        ->and(Xp::publicName('Ли Хуа'))->toBe('Ли Х.');
});

it('рассылка о новом вебинаре и задании идёт в очередь: запрос преподавателя вставку не ждёт', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    enrollUser($student, $course);
    Queue::fake();

    $this->postJson('/v1/webinars', ['courseId' => $course->id, 'title' => 'Вебинар', 'startTime' => '2027-02-01T10:00:00Z', 'endTime' => '2027-02-01T11:00:00Z'], bearer($teacher))->assertOk();
    $this->postJson("/v1/lessons/{$lessons[0]->id}/assignments", ['title' => 'Задание', 'description' => 'Д'], bearer($teacher))->assertOk();

    Queue::assertPushed(SendCourseNotification::class, 2);
    Queue::assertPushed(SendCourseNotification::class, fn ($j) => $j->type === 'WEBINAR_NEW' && $j->courseId === $course->id && $j->excludeUserId === $teacher->id);
    Queue::assertPushed(SendCourseNotification::class, fn ($j) => $j->type === 'ASSIGNMENT_NEW' && $j->courseId === $course->id);
    expect(Notification::query()->count())->toBe(0);
});

it('задача рассылки вставляет уведомления записанным, кроме исключённого', function () {
    $teacher = User::factory()->teacher()->create();
    [$course] = makeCourseWithLessons($teacher, 1);
    $a = User::factory()->create();
    $b = User::factory()->create();
    enrollUser($a, $course);
    enrollUser($b, $course);

    app()->call([new SendCourseNotification($course->id, 'WEBINAR_NEW', 'Новый вебинар: Т', 'Начало', '/webinars/x', $a->id), 'handle']);

    expect(Notification::query()->pluck('user_id')->all())->toBe([$b->id]);
    expect(Notification::query()->first())->type->toBe('WEBINAR_NEW')->title->toBe('Новый вебинар: Т')->link->toBe('/webinars/x');
});

it('замена секрета 2FA: неверный новый код не сжигает верный код текущего секрета — повтор в том же окне проходит', function () {
    $u = registerUser();
    $oldSecret = enableTwoFactor($u['token']);
    $newSecret = $this->postJson('/v1/auth/2fa/setup', [], tokenHeader($u['token']))->json('secret');
    $current = app(\App\Services\Totp::class)->codeAt($oldSecret, time() - 30); // текущий шаг потрачен при включении

    $this->postJson('/v1/auth/2fa/enable', ['code' => '000000', 'currentCode' => $current], tokenHeader($u['token']))->assertStatus(400);
    $this->postJson('/v1/auth/2fa/enable', ['code' => app(\App\Services\Totp::class)->now($newSecret), 'currentCode' => $current], tokenHeader($u['token']))->assertOk();

    expect(User::find($u['id'])->totp_secret)->toBe($newSecret);
});

it('администратор отключает 2FA — секрет стирается, повторное «включить» без собственной настройки невозможно', function () {
    $admin = User::factory()->admin()->create();
    $target = User::factory()->create(['totp_secret' => 'JBSWY3DPEHPK3PXP', 'is_2fa_enabled' => true]);

    $this->patchJson("/v1/admin/users/{$target->id}/2fa", ['enabled' => false], bearer($admin))->assertOk()->assertJsonPath('is2faEnabled', false);
    expect(User::find($target->id)->totp_secret)->toBeNull();

    $this->patchJson("/v1/admin/users/{$target->id}/2fa", ['enabled' => true], bearer($admin))->assertStatus(400);
    expect(User::find($target->id)->is_2fa_enabled)->toBeFalse();
});
