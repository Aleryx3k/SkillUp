<?php

use App\Models\AuditLog;
use App\Models\Event;
use App\Models\EventRsvp;
use App\Models\Notification;
use App\Models\Quiz;
use App\Models\User;
use App\Models\Webinar;
use App\Services\Activity;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/*
 * Блок 2.7: кабинет, события, практика, уведомления, рейтинг.
 * Перенос backend/tests/{dashboard,events,rating}.test.ts и теста XP из quizCatalog.test.ts.
 * Хелперы makeCourseWithLessons, enrollUser, makeQuiz, submitQuiz — в CoursesTest.php и QuizTest.php.
 */

function labTask(string $code, int $order = 1, int $reward = 25): string
{
    $id = (string) Str::uuid7();
    DB::table('lab_tasks')->insert(['id' => $id, 'code' => $code, 'title' => "Задание {$code}", 'hint' => null, 'order_num' => $order, 'reward_xp' => $reward]);

    return $id;
}

function makeEvent(array $over = []): Event
{
    $event = (new Event)->forceFill(array_merge(['title' => 'Событие', 'kind' => 'лекция', 'start_at' => now()->addDay(), 'capacity' => 0], $over));
    $event->save();

    return $event->refresh();
}

// ---------------------------------------------------------------- кабинет

it('сводка кабинета: курсы, рейтинг, статистика; ближайший вебинар только свой или по записи', function () {
    $teacher = User::factory()->teacher()->create();
    [$course, , $lessons] = makeCourseWithLessons($teacher, 2);
    $student = User::factory()->create();
    $webinar = fn (Course|App\Models\Course $c, string $title, string $when) => (new Webinar)->forceFill(['course_id' => $c->id, 'teacher_id' => $c->teacher_id, 'title' => $title, 'room_name' => 'r'.uniqid(), 'start_time' => now()->modify($when), 'end_time' => now()->modify($when)->addHour()])->save();
    $webinar($course, 'Свой курс, позже', '+3 day');
    $webinar($course, 'Свой курс, раньше', '+1 day');
    $webinar($course, 'Прошедший', '-1 day');
    [$other] = makeCourseWithLessons(User::factory()->teacher()->create(), 1);
    $webinar($other, 'Чужой курс', '+2 hours');

    $res = $this->getJson('/v1/me/dashboard', bearer($student))->assertOk();
    expect($res->json('rating.xp.total'))->toBe(0)->and($res->json('upcomingWebinar'))->toBeNull()
        ->and(array_keys($res->json('stats')))->toEqualCanonicalizing(['coursesInProgress', 'avgProgress', 'xp'])
        ->and($res->json('courses'))->toBeArray();

    enrollUser($student, $course);
    $this->postJson("/v1/lessons/{$lessons[0]->id}/complete", [], bearer($student))->assertOk();
    $res = $this->getJson('/v1/me/dashboard', bearer($student))->assertOk();
    expect($res->json('upcomingWebinar.title'))->toBe('Свой курс, раньше')
        ->and(array_keys($res->json('upcomingWebinar')))->toEqualCanonicalizing(['id', 'title', 'startAt'])
        ->and($res->json('rating.xp.lessons'))->toBe(10)
        ->and($res->json('stats'))->toBe(['coursesInProgress' => 2, 'avgProgress' => 25, 'xp' => 10]);
    // Преподаватель видит вебинары, которые ведёт сам.
    expect($this->getJson('/v1/me/dashboard', bearer($teacher))->json('upcomingWebinar.title'))->toBe('Свой курс, раньше');
    $this->getJson('/v1/me/dashboard')->assertStatus(401);
});

it('курсы кабинета: все курсы, новые первыми; учитель — строка; плоские уроки по порядку; прогресс и флаг записи', function () {
    $teacher = User::factory()->teacher()->create(['full_name' => 'Анна Учитель']);
    [$course, $module, $lessons] = makeCourseWithLessons($teacher, 2);
    $course->forceFill(['created_at' => now()->subDay()])->save();
    $module2 = $course->modules()->create(['title' => 'М2', 'order_num' => 2]);
    $late = $module2->lessons()->create(['title' => 'Поздний', 'order_num' => 1]);
    [$newer] = makeCourseWithLessons($teacher, 0);
    $student = User::factory()->create();
    enrollUser($student, $course);
    DB::table('lesson_progress')->insert(['id' => (string) Str::uuid7(), 'user_id' => $student->id, 'lesson_id' => $lessons[0]->id, 'completed' => true, 'updated_at' => now()->format('Y-m-d H:i:s.v')]);

    $res = $this->getJson('/v1/me/courses', bearer($student))->assertOk();
    expect(array_column($res->json(), 'id'))->toBe([$newer->id, $course->id])
        ->and($res->json('1'))->toMatchArray(['teacher' => 'Анна Учитель', 'track' => 0, 'lessonsCount' => 3, 'progress' => 33, 'enrolled' => true])
        ->and(array_keys($res->json('1')))->toEqualCanonicalizing(['id', 'title', 'teacher', 'track', 'lessonsCount', 'progress', 'enrolled', 'lessons'])
        ->and(array_column($res->json('1.lessons'), 'title'))->toBe(['Урок 1', 'Урок 2', 'Поздний'])
        ->and(array_keys($res->json('1.lessons.0')))->toEqualCanonicalizing(['id', 'title', 'durationLabel', 'orderNum', 'completed'])
        ->and($res->json('1.lessons.0.completed'))->toBeTrue()
        ->and($res->json('0'))->toMatchArray(['enrolled' => false, 'progress' => 0, 'lessonsCount' => 0]);
});

it('заметка к уроку: пусто → создаётся → обновляется; обрезка по UTF-16; нет урока 404; чужая заметка недоступна', function () {
    $teacher = User::factory()->teacher()->create();
    [, , $lessons] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create();
    $other = User::factory()->create();
    enrollUser($student, $lessons[0]->module->course);
    $url = "/v1/lessons/{$lessons[0]->id}/note";

    $this->getJson($url, bearer($student))->assertOk()->assertExactJson(['content' => '']);
    $saved = $this->putJson($url, ['content' => 'Пересмотреть циклы'], bearer($student))->assertOk();
    expect($saved->json('content'))->toBe('Пересмотреть циклы')->and($saved->json('updatedAt'))->toMatch('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/');
    $this->putJson($url, ['content' => 'Разобрал while'], bearer($student))->assertOk();
    $this->getJson($url, bearer($student))->assertOk()->assertJsonPath('content', 'Разобрал while');
    $this->getJson($url, bearer($other))->assertOk()->assertExactJson(['content' => '']);
    // Без записи заметку не создать, и ответ тот же, что для несуществующего урока: нет оракула существования урока.
    $this->putJson($url, ['content' => 'x'], bearer($other))->assertStatus(404)->assertExactJson(['error' => 'Урок не найден']);
    expect(DB::table('lesson_notes')->count())->toBe(1);

    // 5000 единиц UTF-16: эмодзи занимает две, разрезанная пара не остаётся.
    $long = $this->putJson($url, ['content' => str_repeat('я', 4999).'😀😀'], bearer($student))->assertOk();
    expect(mb_strlen($long->json('content')))->toBe(4999)->and($this->putJson($url, ['content' => str_repeat('😀', 3000)], bearer($student))->json('content'))->toBe(str_repeat('😀', 2500));
    expect($this->putJson($url, ['content' => 42], bearer($student))->json('content'))->toBe('42')
        ->and($this->putJson($url, [], bearer($student))->json('content'))->toBe('');
    $this->putJson($url, ['content' => ['x']], bearer($student))->assertStatus(400);
    $this->putJson('/v1/lessons/00000000-0000-4000-8000-000000000000/note', ['content' => 'x'], bearer($student))->assertStatus(404);
});

it('настройки: ник, тема, город, виджеты; недопустимая тема — авто; ограничения длины; null не становится строкой «null»', function () {
    $student = User::factory()->create();
    $default = $this->getJson('/v1/me/preferences', bearer($student))->assertOk();
    expect($default->json('widgets'))->toEqualCanonicalizing(['wx' => 1, 'st' => 1, 'top' => 1, 'ev' => 1])->and([$default->json('nick'), $default->json('theme'), $default->json('city')])->toBe(['', 'auto', 'Москва']);

    $res = $this->patchJson('/v1/me/preferences', ['nick' => '  Аня  ', 'theme' => 'dark', 'city' => 'Казань', 'widgets' => ['wx' => 0, 'st' => 1, 'top' => true, 'junk' => 1]], bearer($student))->assertOk();
    expect($res->json('widgets'))->toEqualCanonicalizing(['wx' => 0, 'st' => 1, 'top' => 1, 'ev' => 0])->and($res->json('widgets.wx'))->toBe(0)->and($res->json('widgets.top'))->toBe(1)
        ->and([$res->json('nick'), $res->json('theme'), $res->json('city')])->toBe(['Аня', 'dark', 'Казань']);
    $this->getJson('/v1/me/preferences', bearer($student))->assertOk()->assertJsonPath('nick', 'Аня')->assertJsonPath('widgets.wx', 0);

    expect($this->patchJson('/v1/me/preferences', ['theme' => 'neon'], bearer($student))->json('theme'))->toBe('auto')
        ->and($this->patchJson('/v1/me/preferences', ['nick' => str_repeat('я', 30)], bearer($student))->json('nick'))->toBe(str_repeat('я', 20))
        ->and($this->patchJson('/v1/me/preferences', ['nick' => null], bearer($student))->json('nick'))->toBe('')
        ->and($this->patchJson('/v1/me/preferences', ['city' => null], bearer($student))->json('city'))->toBe('Москва')
        ->and($this->patchJson('/v1/me/preferences', ['city' => str_repeat('я', 100)], bearer($student))->json('city'))->toBe(str_repeat('я', 60))
        ->and(array_sum($this->patchJson('/v1/me/preferences', ['widgets' => []], bearer($student))->json('widgets')))->toBe(0)
        ->and($this->patchJson('/v1/me/preferences', [], bearer($student))->json('theme'))->toBe('auto');
    $this->patchJson('/v1/me/preferences', ['nick' => ['x']], bearer($student))->assertStatus(400);
    // Лишние поля пользователя (роль, email) не меняются.
    $this->patchJson('/v1/me/preferences', ['role' => 'ADMIN', 'email' => 'x@y.z', 'fullName' => 'Хакер'], bearer($student))->assertOk();
    expect($student->refresh())->role->toBe('STUDENT')->and($student->email)->not->toBe('x@y.z');
});

// ---------------------------------------------------------------- события

it('события: список по времени с вместимостью и записью; создание — преподаватель/админ, студент 403', function () {
    $later = makeEvent(['title' => 'Позже', 'start_at' => now()->addDays(3), 'capacity' => 10, 'seed_count' => 4]);
    $sooner = makeEvent(['title' => 'Раньше', 'start_at' => now()->addDay()]);
    $student = User::factory()->create();
    $teacher = User::factory()->teacher()->create(['full_name' => 'Пётр Преподаватель']);
    (new EventRsvp)->forceFill(['event_id' => $later->id, 'user_id' => $student->id])->save();

    $res = $this->getJson('/v1/events', bearer($student))->assertOk();
    expect(array_column($res->json(), 'title'))->toBe(['Раньше', 'Позже'])
        ->and($res->json('1'))->toMatchArray(['capacity' => 10, 'booked' => 5, 'isFull' => false, 'fillPercent' => 50, 'rsvped' => true, 'kind' => 'лекция', 'place' => 'Вебинар'])
        ->and(array_keys($res->json('1')))->toEqualCanonicalizing(['id', 'title', 'kind', 'startAt', 'place', 'capacity', 'booked', 'isFull', 'fillPercent', 'rsvped'])
        ->and($res->json('0'))->toMatchArray(['booked' => 0, 'fillPercent' => 0, 'rsvped' => false]);
    $this->getJson('/v1/events')->assertStatus(401);

    $this->postJson('/v1/events', ['title' => 'Событие', 'startAt' => now()->toIso8601String()], bearer($student))->assertStatus(403);
    $created = $this->postJson('/v1/events', ['title' => '  Хакатон ', 'kind' => 'хакатон', 'startAt' => '2026-12-01T10:00:00Z', 'capacity' => 5, 'place' => 'Лаборатория'], bearer($teacher))->assertOk();
    expect($created->json())->toMatchArray(['title' => 'Хакатон', 'kind' => 'хакатон', 'startAt' => '2026-12-01T10:00:00.000Z', 'place' => 'Лаборатория', 'capacity' => 5, 'booked' => 0, 'isFull' => false, 'rsvped' => false])
        ->and(AuditLog::query()->where('action', 'Создано событие «Хакатон»')->value('actor'))->toBe('Пётр Преподаватель');
    $this->postJson('/v1/events', ['title' => 'Админ', 'startAt' => '2026-12-01T10:00:00Z'], bearer(User::factory()->admin()->create()))->assertOk()->assertJsonPath('kind', 'лекция')->assertJsonPath('capacity', 0);
});

it('создание события: нет названия или даты — 400 с текстом Node; нецелая вместимость и неверная дата — 400', function () {
    $teacher = User::factory()->teacher()->create();
    $ok = ['title' => 'Т', 'startAt' => '2026-12-01T10:00:00Z'];

    $this->postJson('/v1/events', ['startAt' => '2026-12-01T10:00:00Z'], bearer($teacher))->assertStatus(400)->assertExactJson(['error' => 'Укажите название и дату события']);
    $this->postJson('/v1/events', ['title' => 'Т'], bearer($teacher))->assertStatus(400)->assertExactJson(['error' => 'Укажите название и дату события']);
    $this->postJson('/v1/events', ['title' => '  ', 'startAt' => '2026-12-01T10:00:00Z'], bearer($teacher))->assertStatus(400);
    foreach ([['startAt' => 'завтра'], ['startAt' => '0000-00-00'], ['capacity' => 2.5], ['capacity' => 100001], ['kind' => str_repeat('я', 41)], ['place' => str_repeat('я', 61)], ['title' => str_repeat('я', 256)], ['kind' => ['x']]] as $bad) {
        $this->postJson('/v1/events', $bad + $ok, bearer($teacher))->assertStatus(400);
    }
    foreach (['abc', -3, [1]] as $junk) {
        $this->postJson('/v1/events', $ok + ['capacity' => $junk], bearer($teacher))->assertStatus(400);
    }
    foreach ([null, '', 0, '0'] as $none) {
        expect($this->postJson('/v1/events', $ok + ['capacity' => $none], bearer($teacher))->json('capacity'))->toBe(0);
    }
    expect(Event::query()->count())->toBe(4);
});

it('запись на событие: повтор отменяет; 404 нет события; 409 заполнено; XP и день активности; отмена возвращает XP', function () {
    $event = makeEvent(['capacity' => 5]);
    $student = User::factory()->create();

    $first = $this->postJson("/v1/events/{$event->id}/rsvp", [], bearer($student))->assertOk();
    expect($first->json())->toMatchArray(['rsvped' => true, 'cancelled' => false, 'booked' => 1])
        ->and(DB::table('activity_days')->where('user_id', $student->id)->count())->toBe(1)
        ->and($this->getJson('/v1/rating/me', bearer($student))->json('xp.events'))->toBe(5);
    $second = $this->postJson("/v1/events/{$event->id}/rsvp", [], bearer($student))->assertOk();
    expect($second->json())->toMatchArray(['rsvped' => false, 'cancelled' => true, 'booked' => 0])
        ->and($this->getJson('/v1/rating/me', bearer($student))->json('xp.events'))->toBe(0)
        ->and(EventRsvp::query()->count())->toBe(0);

    $this->postJson('/v1/events/00000000-0000-4000-8000-000000000000/rsvp', [], bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Событие не найдено']);

    $tight = makeEvent(['capacity' => 1]);
    $a = User::factory()->create();
    $b = User::factory()->create();
    $this->postJson("/v1/events/{$tight->id}/rsvp", [], bearer($a))->assertOk()->assertJsonPath('isFull', true);
    $this->postJson("/v1/events/{$tight->id}/rsvp", [], bearer($b))->assertStatus(409)->assertJsonPath('error', 'Событие заполнено, свободных мест нет');
    // Тот, кто уже записан, может отменить запись и у заполненного события.
    $this->postJson("/v1/events/{$tight->id}/rsvp", [], bearer($a))->assertOk()->assertJsonPath('cancelled', true);
    $this->postJson("/v1/events/{$tight->id}/rsvp", [], bearer($b))->assertOk();
    // Сид-наполнение занимает места.
    $seeded = makeEvent(['capacity' => 3, 'seed_count' => 3]);
    $this->postJson("/v1/events/{$seeded->id}/rsvp", [], bearer($a))->assertStatus(409);
    // Без ограничения вместимости (0) записываются все.
    $open = makeEvent(['capacity' => 0, 'seed_count' => 100]);
    $this->postJson("/v1/events/{$open->id}/rsvp", [], bearer($a))->assertOk()->assertJsonPath('isFull', false);
});

it('удаление события: преподаватель и админ, записи удаляются каскадом; студент 403; нет события 404', function () {
    $event = makeEvent();
    $student = User::factory()->create();
    (new EventRsvp)->forceFill(['event_id' => $event->id, 'user_id' => $student->id])->save();

    $this->deleteJson("/v1/events/{$event->id}", [], bearer($student))->assertStatus(403);
    $this->deleteJson("/v1/events/{$event->id}", [], bearer(User::factory()->teacher()->create()))->assertOk()->assertExactJson(['ok' => true]);
    expect(Event::query()->count())->toBe(0)->and(EventRsvp::query()->count())->toBe(0);
    $this->deleteJson("/v1/events/{$event->id}", [], bearer(User::factory()->admin()->create()))->assertStatus(404)->assertExactJson(['error' => 'Событие не найдено']);
});

// ---------------------------------------------------------------- практика

it('практика: решение проверяет сервер — без верного ответа XP не начисляется, подсказка check ничего не отмечает', function () {
    foreach (['pz', 'bg', 'ct', 'mm'] as $i => $code) {
        labTask($code, $i + 1);
    }
    $student = User::factory()->create();
    $post = fn (string $code, string $action, array $body) => $this->postJson("/v1/lab/tasks/{$code}/{$action}", $body, bearer($student));
    $xp = fn () => DB::table('lab_completions')->where('user_id', $student->id)->count();

    // Пустой запрос (как раньше) и неверные ответы не засчитываются; ответ приходит с объяснением.
    $post('pz', 'complete', [])->assertStatus(422)->assertJsonPath('error', 'Решение неверное');
    $post('pz', 'complete', ['answer' => [3, 1, 0, 2]])->assertStatus(422)->assertJsonPath('message', fn ($m) => str_contains($m, 'Порядок неверный'));
    $post('pz', 'complete', ['answer' => ['0', '1', '2', '3']])->assertStatus(422); // строки вместо чисел
    $post('bg', 'complete', ['answer' => 1])->assertStatus(422)->assertJsonPath('message', 'Строка 2 в порядке. Посмотрите, что происходит внутри цикла.');
    $post('bg', 'complete', ['answer' => '4'])->assertStatus(422);
    $post('ct', 'complete', ['answer' => 75])->assertStatus(422);
    $post('ct', 'complete', ['answer' => 500])->assertStatus(422);
    $post('mm', 'complete', ['answer' => ['list' => '[]']])->assertStatus(422)->assertJsonPath('message', 'Найдены не все пары.');
    $post('mm', 'complete', ['answer' => ['dict' => '[]', 'list' => '[]', 'tuple' => '()']])->assertStatus(422);
    $post('mm', 'complete', ['answer' => ['list' => '[]', 'dict' => '{}', 'tuple' => '()', 'set' => '{}']])->assertStatus(422);
    expect($xp())->toBe(0);

    // check: только вердикт, без отметки.
    $post('bg', 'check', ['answer' => 4])->assertOk()->assertJson(['correct' => true]);
    $post('bg', 'check', ['answer' => 0])->assertOk()->assertJson(['correct' => false]);
    $post('mm', 'check', ['answer' => ['dict' => '{}']])->assertOk()->assertJson(['correct' => true, 'message' => 'dict — {}. Дальше.']);
    $post('mm', 'check', ['answer' => ['dict' => '[]']])->assertOk()->assertJson(['correct' => false, 'message' => 'dict — не []. Попробуйте ещё раз.']);
    $post('nope', 'check', ['answer' => 1])->assertStatus(404);
    expect($xp())->toBe(0);

    // Верные решения засчитываются, контраст — по расчёту сервера (тёмный текст проходит AA, светлый нет).
    $post('pz', 'complete', ['answer' => [0, 1, 2, 3]])->assertOk()->assertJson(['rewardXp' => 25]);
    $post('bg', 'complete', ['answer' => 4])->assertOk()->assertJson(['rewardXp' => 25]);
    $post('ct', 'complete', ['answer' => 10])->assertOk()->assertJson(['rewardXp' => 25]);
    $post('mm', 'complete', ['answer' => ['tuple' => '()', 'list' => '[]', 'dict' => '{}']])->assertOk()->assertJson(['rewardXp' => 25]);
    expect($xp())->toBe(4);
    // Повторное верное решение XP не добавляет; неверное после выполнения всё равно отклоняется.
    $post('bg', 'complete', ['answer' => 4])->assertOk()->assertJson(['alreadyDone' => true, 'rewardXp' => 0]);
    $post('bg', 'complete', ['answer' => 0])->assertStatus(422);
});

it('практика: задание без проверки на сервере не засчитывается', function () {
    labTask('zz', 1);
    $student = User::factory()->create();
    $this->postJson('/v1/lab/tasks/zz/complete', ['answer' => 1], bearer($student))->assertStatus(422)->assertJsonPath('error', 'Это задание пока нельзя засчитать');
    expect(DB::table('lab_completions')->count())->toBe(0);
});

it('практика: список с отметками; выполнение даёт XP один раз; 404 неизвестное задание; код чувствителен к регистру', function () {
    labTask('bg', 2);
    labTask('pz', 1);
    $student = User::factory()->create();

    $list = $this->getJson('/v1/lab/tasks', bearer($student))->assertOk();
    expect(array_column($list->json(), 'code'))->toBe(['pz', 'bg'])
        ->and(array_keys($list->json('0')))->toEqualCanonicalizing(['code', 'title', 'hint', 'rewardXp', 'completed', 'completedAt'])
        ->and($list->json('0'))->toMatchArray(['completed' => false, 'completedAt' => null, 'rewardXp' => 25]);

    $done = $this->postJson('/v1/lab/tasks/pz/complete', ['answer' => [0, 1, 2, 3]], bearer($student))->assertOk();
    expect($done->json())->toMatchArray(['ok' => true, 'alreadyDone' => false, 'rewardXp' => 25])
        ->and($done->json('xp.lab'))->toBe(25)
        ->and(DB::table('activity_days')->where('user_id', $student->id)->count())->toBe(1);
    $again = $this->postJson('/v1/lab/tasks/pz/complete', ['answer' => [0, 1, 2, 3]], bearer($student))->assertOk();
    expect($again->json())->toMatchArray(['alreadyDone' => true, 'rewardXp' => 0])->and($again->json('xp.lab'))->toBe(25);

    $tasks = $this->getJson('/v1/lab/tasks', bearer($student))->json();
    expect($tasks[0]['completed'])->toBeTrue()->and($tasks[0]['completedAt'])->toMatch('/Z$/')->and($tasks[1]['completed'])->toBeFalse();
    $this->postJson('/v1/lab/tasks/nope/complete', ['answer' => [0, 1, 2, 3]], bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Задание не найдено']);
    $this->postJson('/v1/lab/tasks/PZ/complete', ['answer' => [0, 1, 2, 3]], bearer($student))->assertStatus(404);
});

// ---------------------------------------------------------------- уведомления

it('уведомления: только свои, новые первыми, не больше 50; прочитать одно/все; чужое и несуществующее — ok без изменений', function () {
    $me = User::factory()->create();
    $other = User::factory()->create();
    $make = function (User $u, string $title, string $age = '0 seconds') {
        $n = (new Notification)->forceFill(['user_id' => $u->id, 'type' => 'T', 'title' => $title, 'body' => 'тело', 'link' => '/x']);
        $n->save();
        $n->forceFill(['created_at' => now()->modify("-{$age}")])->save();

        return $n;
    };
    $old = $make($me, 'Старое', '2 hours');
    $new = $make($me, 'Новое', '1 minute');
    $foreign = $make($other, 'Чужое');

    $res = $this->getJson('/v1/me/notifications', bearer($me))->assertOk();
    expect(array_column($res->json(), 'title'))->toBe(['Новое', 'Старое'])
        ->and(array_keys($res->json('0')))->toEqualCanonicalizing(['id', 'userId', 'type', 'title', 'body', 'link', 'isRead', 'createdAt'])
        ->and($res->json('0.isRead'))->toBeFalse();
    $this->getJson('/v1/me/notifications/unread-count', bearer($me))->assertOk()->assertExactJson(['count' => 2]);

    $this->postJson("/v1/notifications/{$foreign->id}/read", [], bearer($me))->assertOk()->assertExactJson(['ok' => true]);
    expect($foreign->refresh()->is_read)->toBeFalse();
    $this->postJson('/v1/notifications/00000000-0000-4000-8000-000000000000/read', [], bearer($me))->assertOk()->assertExactJson(['ok' => true]);
    $this->postJson("/v1/notifications/{$new->id}/read", [], bearer($me))->assertOk();
    $this->getJson('/v1/me/notifications/unread-count', bearer($me))->assertExactJson(['count' => 1]);
    $this->postJson('/v1/me/notifications/read-all', [], bearer($me))->assertOk()->assertExactJson(['ok' => true]);
    $this->getJson('/v1/me/notifications/unread-count', bearer($me))->assertExactJson(['count' => 0]);
    expect($foreign->refresh()->is_read)->toBeFalse();

    for ($i = 0; $i < 55; $i++) {
        $make($me, "n{$i}", "{$i} seconds");
    }
    expect($this->getJson('/v1/me/notifications', bearer($me))->json())->toHaveCount(50);
});

// ---------------------------------------------------------------- рейтинг

it('рейтинг: новый студент — нулевой XP, уровень «Новичок», серия 0, все достижения закрыты', function () {
    $student = User::factory()->create();
    $res = $this->getJson('/v1/rating/me', bearer($student))->assertOk();
    expect($res->json('xp'))->toBe(['lessons' => 0, 'quizzes' => 0, 'lab' => 0, 'events' => 0, 'total' => 0, 'level' => 0, 'levelName' => 'Новичок', 'nextLevelXp' => 40, 'toNextLevel' => 40])
        ->and($res->json('streak'))->toBe(0)->and($res->json('week'))->toBe(array_fill(0, 7, false))
        ->and(array_column($res->json('achievements'), 'unlocked'))->toBe(array_fill(0, 7, false))
        ->and(array_column($res->json('achievements'), 'code'))->toBe(['first_lesson', 'perfect_test', 'practitioner', 'lab_master', 'graduate', 'on_streak', 'activist'])
        ->and($res->json())->toMatchArray(['myRank' => 1, 'totalStudents' => 1, 'levelProgressPercent' => 0]);
    $this->getJson('/v1/rating/me')->assertStatus(401);
});

it('отметка активности: серия 1, неделя заканчивается сегодняшним днём; повтор в тот же день ничего не меняет', function () {
    $student = User::factory()->create();
    $this->postJson('/v1/me/activity', [], bearer($student))->assertOk()->assertExactJson(['streak' => 1]);
    $this->postJson('/v1/me/activity', [], bearer($student))->assertOk()->assertExactJson(['streak' => 1]);

    $summary = $this->getJson('/v1/rating/me', bearer($student))->json();
    expect($summary['streak'])->toBe(1)->and($summary['week'][6])->toBeTrue()->and($summary['week'][5])->toBeFalse()
        ->and(DB::table('activity_days')->where('user_id', $student->id)->count())->toBe(1);
});

it('серия считается по подряд идущим дням, а без сегодняшней отметки — до вчера; пропуск обрывает серию', function () {
    $student = User::factory()->create();
    $day = fn (int $ago) => Carbon::createFromFormat('Y-m-d', Activity::today(), 'UTC')->subDays($ago)->format('Y-m-d');
    $mark = fn (int ...$ago) => collect($ago)->each(fn ($a) => DB::table('activity_days')->insert(['id' => (string) Str::uuid7(), 'user_id' => $student->id, 'day' => $day($a), 'created_at' => now()->format('Y-m-d H:i:s.v')]));

    $mark(1, 2, 3, 5);
    $res = $this->getJson('/v1/rating/me', bearer($student))->json();
    expect($res['streak'])->toBe(3)->and($res['week'])->toBe([false, true, false, true, true, true, false])
        ->and(collect($res['achievements'])->firstWhere('code', 'on_streak')['unlocked'])->toBeTrue();
    $this->postJson('/v1/me/activity', [], bearer($student))->assertExactJson(['streak' => 4]);
});

it('XP: урок 10, балл теста 4 (а не процент; за тест — лучшая попытка), задание практики по reward_xp, запись на событие 5; уровни по sqrt(XP/40)', function () {
    $fx = makeQuiz(); // 4 вопроса по 2 балла = 8 баллов
    labTask('pz', 1, 25);
    $student = User::factory()->create();
    enrollUser($student, $fx['course']);

    submitQuiz($student, $fx, 'half')->assertOk(); // верны два вопроса = 4 балла = 16 XP
    expect($this->getJson('/v1/rating/me', bearer($student))->json('xp.quizzes'))->toBe(16);
    submitQuiz($student, $fx, 'all')->assertOk(); // лучшая попытка: 8 баллов = 32 XP (а не сумма 16 + 32 и не 100×4 + 50×4)
    expect($this->getJson('/v1/rating/me', bearer($student))->json('xp.quizzes'))->toBe(32);
    submitQuiz($student, $fx, 'none')->assertOk(); // худшая пересдача XP не отнимает
    expect($this->getJson('/v1/rating/me', bearer($student))->json('xp.quizzes'))->toBe(32);

    $this->postJson('/v1/lab/tasks/pz/complete', ['answer' => [0, 1, 2, 3]], bearer($student))->assertOk();
    $event = makeEvent();
    $this->postJson("/v1/events/{$event->id}/rsvp", [], bearer($student))->assertOk();
    $lesson = $fx['lesson'];
    $this->postJson("/v1/lessons/{$lesson->id}/complete", [], bearer($student))->assertOk();

    $xp = $this->getJson('/v1/rating/me', bearer($student))->json('xp');
    expect($xp)->toMatchArray(['lessons' => 10, 'quizzes' => 32, 'lab' => 25, 'events' => 5, 'total' => 72, 'level' => 1, 'levelName' => 'Ученик', 'nextLevelXp' => 160, 'toNextLevel' => 88]);
    // Достижения: отличник, практик (1 из 1 — «мастер практики»), выпускник, первый урок, активист.
    $unlocked = collect($this->getJson('/v1/rating/me', bearer($student))->json('achievements'))->where('unlocked', true)->pluck('code')->all();
    expect($unlocked)->toEqualCanonicalizing(['first_lesson', 'perfect_test', 'lab_master', 'graduate', 'activist']);
});

it('таблица лидеров: только студенты, по XP, при равенстве — по имени (русская сортировка); ник вместо ФИО; место подряд с 1', function () {
    $mk = fn (string $name, ?string $nick = null) => User::factory()->create(['full_name' => $name, 'nick' => $nick]);
    $b = $mk('Борис');
    $a = $mk('Анна');
    $e = $mk('Ёлкин');
    $v = $mk('Вера', '  Звезда ');
    User::factory()->teacher()->create(['full_name' => 'Учитель']);
    labTask('pz');
    $this->postJson('/v1/lab/tasks/pz/complete', ['answer' => [0, 1, 2, 3]], bearer($v))->assertOk(); // 25 XP

    $res = $this->getJson('/v1/rating', bearer($b))->assertOk();
    expect(array_column($res->json('rows'), 'name'))->toBe(['Звезда', 'Анна', 'Борис', 'Ёлкин'])
        ->and(array_column($res->json('rows'), 'rank'))->toBe([1, 2, 3, 4])
        ->and($res->json('myRank'))->toBe(3)
        ->and(array_column($res->json('rows'), 'isMe'))->toBe([false, false, true, false])
        ->and(array_keys($res->json('rows.0')))->toEqualCanonicalizing(['userId', 'name', 'xp', 'levelName', 'isMe', 'rank'])
        ->and($res->json('rows.0'))->toMatchArray(['userId' => $v->id, 'xp' => 25, 'levelName' => 'Новичок']);
    // Преподаватель в таблице не участвует: его место 0.
    $teacher = User::query()->where('role', 'TEACHER')->first();
    $this->getJson('/v1/rating', bearer($teacher))->assertJsonPath('myRank', 0);
    $summary = $this->getJson('/v1/rating/me', bearer($b))->json();
    expect($summary['myRank'])->toBe(3)->and($summary['totalStudents'])->toBe(4)->and(array_column($summary['top'], 'name'))->toBe(['Звезда', 'Анна', 'Борис']);
});

it('рейтинг считается агрегатами: число запросов не растёт с числом студентов', function () {
    labTask('pz');
    $users = User::factory()->count(30)->create();
    $viewer = $users[0];

    DB::enableQueryLog();
    $this->getJson('/v1/rating', bearer($viewer))->assertOk();
    $few = count(DB::getQueryLog());
    DB::flushQueryLog();
    User::factory()->count(60)->create();
    DB::flushQueryLog();
    $this->getJson('/v1/rating', bearer($viewer))->assertOk();
    $many = count(DB::getQueryLog());

    expect($many)->toBe($few)->and($many)->toBeLessThan(15);
});

// ---------------------------------------------------------------- исправления по ревью блока 2.7

it('ник и город «0» — обычные значения, как в JS; управляющие и bidi-символы в нике — 400', function () {
    $student = User::factory()->create();
    $res = $this->patchJson('/v1/me/preferences', ['nick' => '0', 'city' => '0'], bearer($student))->assertOk();
    expect([$res->json('nick'), $res->json('city')])->toBe(['0', '0']);
    foreach (["\u{202E}evil", "a\u{0007}b", "x\u{200F}"] as $bad) {
        $this->patchJson('/v1/me/preferences', ['nick' => $bad], bearer($student))->assertStatus(400);
    }
});

it('дата события: «YYYY-MM-DD» — UTC, время без смещения — московское; год по UTC от 1970 до 9999, без ошибки 500', function () {
    $teacher = User::factory()->teacher()->create();
    $at = fn (string $s) => $this->postJson('/v1/events', ['title' => 'Т', 'startAt' => $s], bearer($teacher));

    expect($at('2027-03-10')->assertOk()->json('startAt'))->toBe('2027-03-10T00:00:00.000Z')
        ->and($at('2027-03-10T10:00')->assertOk()->json('startAt'))->toBe('2027-03-10T07:00:00.000Z');
    foreach (['9999-12-31T23:59:59-12:00', '1970-01-01T00:00:00+14:00', '1969-12-31T23:59:59Z'] as $bad) {
        $at($bad)->assertStatus(400);
    }
    $at('9999-12-31T23:59:59Z')->assertOk();
});

it('таблица лидеров: кэш на заданное время, при нуле — всегда свежие данные; расчёт не зависит от числа студентов', function () {
    $a = User::factory()->create(['full_name' => 'Анна']);
    $b = User::factory()->create(['full_name' => 'Борис']);
    labTask('pz');

    config(['skillup.rating_cache_ttl' => 60]);
    expect($this->getJson('/v1/rating', bearer($a))->json('myRank'))->toBe(1);
    $this->postJson('/v1/lab/tasks/pz/complete', ['answer' => [0, 1, 2, 3]], bearer($b))->assertOk();
    // Таблица закэширована: место ещё старое, а своё XP в сводке уже свежее.
    expect($this->getJson('/v1/rating', bearer($a))->json('myRank'))->toBe(1)
        ->and($this->getJson('/v1/rating/me', bearer($b))->json('xp.lab'))->toBe(25);
    Illuminate\Support\Facades\Cache::forget('rating:rows');
    expect($this->getJson('/v1/rating', bearer($a))->json('myRank'))->toBe(2);

    config(['skillup.rating_cache_ttl' => 0]);
    $this->postJson('/v1/lab/tasks/pz/complete', ['answer' => [0, 1, 2, 3]], bearer($a))->assertOk();
    $this->postJson('/v1/me/activity', [], bearer($a));
    expect($this->getJson('/v1/rating', bearer($a))->json('rows.0.xp'))->toBe(25);
});

it('рейтинг выдерживает больше 65535 студентов: в запросах нет списка id', function () {
    $rows = [];
    for ($i = 0; $i < 66000; $i++) {
        $rows[] = ['id' => (string) Str::uuid7(), 'email' => "bulk{$i}@t.local", 'password_hash' => 'x', 'full_name' => "С{$i}", 'role' => 'STUDENT', 'created_at' => now()->format('Y-m-d H:i:s.v')];
    }
    foreach (array_chunk($rows, 4000) as $chunk) {
        DB::table('users')->insert($chunk);
    }
    $viewer = User::factory()->create();
    $this->getJson('/v1/rating', bearer($viewer))->assertOk()->assertJsonCount(66001, 'rows');
});
