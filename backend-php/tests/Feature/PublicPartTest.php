<?php

use App\Models\Course;
use App\Models\CourseApplication;
use App\Models\Enrollment;
use App\Models\Review;
use App\Models\SupportTicket;
use App\Models\User;

/*
 * Публичная часть из брифа (ТЗ FR-29…FR-34, BR-13): каталог без входа, преподаватели, отзывы, заявка на курс, техподдержка,
 * капча, модерация администратором. Капча в тестах по умолчанию выключена (phpunit.xml); отдельные тесты включают её.
 */

function publicCourse(string $title = 'Основы Python', ?User $teacher = null): Course
{
    $teacher ??= User::factory()->teacher()->create(['full_name' => 'Пётр Сидоров']);
    $course = (new Course)->forceFill(['title' => $title, 'description' => 'Для начинающих', 'teacher_id' => $teacher->id]);
    $course->save();
    $module = $course->modules()->create(['title' => 'Введение', 'order_num' => 1]);
    $module->lessons()->create(['title' => 'Первый урок', 'content' => 'СЕКРЕТНЫЙ ТЕКСТ УРОКА', 'order_num' => 1]);

    return $course;
}

function solveCaptcha(string $question): int
{
    preg_match('/(\d+) ([+−×]) (\d+)/u', $question, $m);

    switch ($m[2]) {
        case '+':
            return $m[1] + $m[3];
        case '−':
            return $m[1] - $m[3];
        default:
            return $m[1] * $m[3];
    }
}

it('каталог открыт без входа, ищет по названию и не отдаёт содержимое уроков и почту', function () {
    publicCourse('Основы Python');
    publicCourse('Веб-дизайн');

    $all = $this->getJson('/v1/public/courses')->assertOk()->json();
    expect($all)->toHaveCount(2)->and($all[0])->toHaveKeys(['id', 'title', 'teacher', 'modulesCount', 'lessonsCount', 'rating']);
    expect($all[0]['lessonsCount'])->toBe(1);

    $found = $this->getJson('/v1/public/courses?search='.urlencode('python'))->assertOk()->json();
    expect($found)->toHaveCount(1)->and($found[0]['title'])->toBe('Основы Python');
    $this->getJson('/v1/public/courses?search='.urlencode('%'))->assertOk()->assertExactJson([]); // «%» не подстановочный знак
    $this->getJson('/v1/public/courses?search[]=x')->assertStatus(400);

    $raw = $this->getJson('/v1/public/courses/'.$all[0]['id'])->assertOk()->getContent();
    expect($raw)->toContain('Первый урок')->not->toContain('СЕКРЕТНЫЙ ТЕКСТ')->not->toContain('@');
    $this->getJson('/v1/public/courses/00000000-0000-4000-8000-000000000000')->assertStatus(404);
    $this->getJson('/v1/public/courses/not-a-uuid')->assertStatus(404);
});

it('портфолио преподавателя: описание ставит только преподаватель, на сайте видны курсы и «О себе»', function () {
    $teacher = User::factory()->teacher()->create(['full_name' => 'Анна Волкова']);
    $student = User::factory()->create();
    publicCourse('Курс Анны', $teacher);

    $this->patchJson('/v1/auth/me', ['fullName' => 'Анна Волкова', 'bio' => 'Десять лет в разработке'], bearer($student))->assertStatus(403);
    $this->patchJson('/v1/auth/me', ['fullName' => 'Анна Волкова', 'bio' => str_repeat('я', 2001)], bearer($teacher))->assertStatus(400);
    $this->patchJson('/v1/auth/me', ['fullName' => 'Анна Волкова', 'bio' => ['x']], bearer($teacher))->assertStatus(400);
    $this->patchJson('/v1/auth/me', ['fullName' => 'Анна Волкова', 'bio' => ' Десять лет в разработке '], bearer($teacher))->assertOk()->assertJsonPath('bio', 'Десять лет в разработке');

    $list = $this->getJson('/v1/public/teachers')->assertOk()->json();
    expect($list)->toHaveCount(1)->and($list[0]['courses'][0]['title'])->toBe('Курс Анны')->and($list[0])->not->toHaveKey('email');
    $this->getJson('/v1/public/teachers/'.$teacher->id)->assertOk()->assertJsonPath('bio', 'Десять лет в разработке');
    $this->getJson('/v1/public/teachers/'.$student->id)->assertStatus(404); // студент — не преподаватель
    // Имя без изменения bio не стирает описание.
    $this->patchJson('/v1/auth/me', ['fullName' => 'Анна В.'], bearer($teacher))->assertOk()->assertJsonPath('bio', 'Десять лет в разработке');
});

it('отзыв: только записанный студент, один на курс; на сайте после одобрения, автор сокращён', function () {
    $course = publicCourse();
    $student = User::factory()->create(['full_name' => 'Иван Петров']);
    $stranger = User::factory()->create();
    (new Enrollment)->forceFill(['user_id' => $student->id, 'course_id' => $course->id])->save();
    $url = "/v1/courses/{$course->id}/reviews";

    $this->postJson($url, ['rating' => 5, 'text' => 'Очень понятные уроки'])->assertStatus(401);
    $this->postJson($url, ['rating' => 5, 'text' => 'Очень понятные уроки'], bearer($stranger))->assertStatus(403);
    $this->postJson($url, ['rating' => 5, 'text' => 'Очень понятные уроки'], bearer($course->teacher))->assertStatus(403);
    foreach ([0, 6, '5', 4.5, null] as $bad) {
        $this->postJson($url, ['rating' => $bad, 'text' => 'Очень понятные уроки'], bearer($student))->assertStatus(400);
    }
    $this->postJson($url, ['rating' => 5, 'text' => 'мало'], bearer($student))->assertStatus(400);
    $this->postJson($url, ['rating' => 5, 'text' => 'Очень понятные уроки'], bearer($student))->assertOk()->assertJsonPath('status', 'PENDING');
    $this->postJson($url, ['rating' => 4, 'text' => 'Второй отзыв на тот же курс'], bearer($student))->assertStatus(409);

    // Пока не одобрен — на сайте его нет.
    $this->getJson('/v1/public/reviews')->assertOk()->assertExactJson([]);
    $review = Review::query()->firstOrFail();
    $admin = User::factory()->admin()->create();
    $this->patchJson("/v1/admin/reviews/{$review->id}", ['status' => 'APPROVED'], bearer($student))->assertStatus(403);
    $this->patchJson("/v1/admin/reviews/{$review->id}", ['status' => 'BAD'], bearer($admin))->assertStatus(400);
    $this->patchJson("/v1/admin/reviews/{$review->id}", ['status' => 'APPROVED'], bearer($admin))->assertOk();

    $public = $this->getJson('/v1/public/reviews')->assertOk()->json();
    expect($public)->toHaveCount(1)->and($public[0]['author'])->toBe('Иван П.')->and($public[0]['course']['title'])->toBe('Основы Python');
    expect(json_encode($public))->not->toContain('Петров');
    $card = $this->getJson("/v1/public/courses/{$course->id}")->json();
    expect($card['rating'])->toEqual(['count' => 1, 'average' => 5])->and($card['reviews'])->toHaveCount(1);

    $this->getJson('/v1/admin/reviews?status=APPROVED', bearer($admin))->assertOk()->assertJsonPath('0.author.email', $student->email);
    $this->patchJson("/v1/admin/reviews/{$review->id}", ['status' => 'HIDDEN'], bearer($admin))->assertOk();
    $this->getJson('/v1/public/reviews')->assertExactJson([]);
    $this->deleteJson("/v1/admin/reviews/{$review->id}", [], bearer($admin))->assertOk();
    expect(Review::query()->count())->toBe(0);
});

it('заявка на курс: проверка полей, повтор за сутки не плодит записи, видна администратору', function () {
    $course = publicCourse();
    $admin = User::factory()->admin()->create();
    $ok = ['name' => 'Мария Лебедева', 'email' => 'Maria@Test.local', 'phone' => '+7 (900) 123-45-67', 'courseId' => $course->id, 'message' => 'Хочу на вечерний поток'];

    foreach ([['name' => ''], ['name' => "Ма\u{200B}рия"], ['email' => 'nomail'], ['phone' => 'abc'], ['courseId' => 'не-uuid'], ['courseId' => '00000000-0000-4000-8000-000000000000'], ['message' => str_repeat('я', 1001)]] as $bad) {
        $this->postJson('/v1/public/applications', $bad + $ok)->assertStatus(400);
    }
    expect(CourseApplication::query()->count())->toBe(0);

    $this->postJson('/v1/public/applications', $ok)->assertOk()->assertExactJson(['ok' => true]);
    $this->postJson('/v1/public/applications', $ok)->assertOk(); // двойная отправка
    $this->postJson('/v1/public/applications', ['courseId' => null] + $ok)->assertOk(); // другой «курс» — новая заявка
    expect(CourseApplication::query()->count())->toBe(2)->and(CourseApplication::query()->first()->email)->toBe('maria@test.local');

    $this->getJson('/v1/admin/applications', bearer($admin))->assertOk()->assertJsonCount(2);
    $this->getJson('/v1/admin/applications')->assertStatus(401);
    $id = CourseApplication::query()->first()->id;
    $this->patchJson("/v1/admin/applications/{$id}", ['status' => 'DONE'], bearer($admin))->assertOk();
    $this->getJson('/v1/admin/applications?status=NEW', bearer($admin))->assertOk()->assertJsonCount(1);
    expect(\App\Models\Notification::query()->where('user_id', $admin->id)->where('type', 'application')->count())->toBe(2);
});

it('техподдержка: гость открывает обращение, читает ответы по секретному токену, администратор отвечает и закрывает', function () {
    $admin = User::factory()->admin()->create();
    $body = ['name' => 'Гость', 'email' => 'guest@test.local', 'text' => 'Не могу войти'];

    $this->postJson('/v1/public/support/tickets', ['text' => ''] + $body)->assertStatus(400);
    $this->postJson('/v1/public/support/tickets', ['email' => 'bad'] + $body)->assertStatus(400);
    $created = $this->postJson('/v1/public/support/tickets', $body)->assertOk()->json();
    expect($created['token'])->toMatch('/^[0-9a-f]{40}$/');
    $token = $created['token'];

    $view = $this->getJson("/v1/public/support/tickets/{$token}")->assertOk()->json();
    expect($view['messages'])->toHaveCount(1)->and($view)->not->toHaveKeys(['token', 'email']);
    $this->getJson('/v1/public/support/tickets/'.str_repeat('0', 40))->assertStatus(404);
    $this->getJson('/v1/public/support/tickets/'.$created['id'])->assertStatus(404); // id не заменяет токен

    $this->postJson("/v1/public/support/tickets/{$token}/messages", ['text' => 'Ещё уточню: пишет «неверный пароль»'])->assertOk()->assertJsonCount(2, 'messages');
    $this->postJson("/v1/public/support/tickets/{$token}/messages", ['text' => '  '])->assertStatus(400);

    $this->getJson('/v1/admin/support/tickets', bearer(User::factory()->create()))->assertStatus(403);
    $list = $this->getJson('/v1/admin/support/tickets?status=OPEN', bearer($admin))->assertOk()->json();
    expect($list)->toHaveCount(1)->and($list[0]['email'])->toBe('guest@test.local')->and($list[0]['messagesCount'])->toBe(2);
    $this->postJson("/v1/admin/support/tickets/{$created['id']}/messages", ['text' => 'Сбросили пароль, попробуйте снова'], bearer($admin))->assertOk();
    $after = $this->getJson("/v1/public/support/tickets/{$token}")->json();
    expect(collect($after['messages'])->pluck('author')->all())->toBe(['USER', 'USER', 'STAFF']);

    $this->patchJson("/v1/admin/support/tickets/{$created['id']}", ['status' => 'CLOSED'], bearer($admin))->assertOk();
    $this->postJson("/v1/public/support/tickets/{$token}/messages", ['text' => 'Спасибо'])->assertStatus(409);
    expect(SupportTicket::query()->where('status', 'CLOSED')->count())->toBe(1);
});

it('капча: верный ответ проходит один раз, неверный, просроченный и подделанный токены отклоняются; формы без капчи закрыты', function () {
    config(['skillup.captcha.enabled' => true]);
    $course = publicCourse();
    $form = ['name' => 'Мария Лебедева', 'email' => 'maria@test.local'];

    $this->postJson('/v1/public/applications', $form)->assertStatus(400);
    $this->postJson('/v1/public/support/tickets', $form + ['text' => 'Вопрос'])->assertStatus(400);
    $this->postJson('/v1/auth/register', ['email' => 'new@test.local', 'password' => 'secret123', 'fullName' => 'Новый'])->assertStatus(400);

    $c = $this->getJson('/v1/public/captcha')->assertOk()->json();
    expect($c['question'])->toMatch('/^Сколько будет \d+ [+−×] \d+\?$/u');
    $answer = solveCaptcha($c['question']);

    $this->postJson('/v1/public/applications', $form + ['captchaToken' => $c['token'], 'captchaAnswer' => $answer + 1])->assertStatus(400);
    $this->postJson('/v1/public/applications', $form + ['captchaToken' => $c['token'].'0', 'captchaAnswer' => $answer])->assertStatus(400);
    $this->postJson('/v1/public/applications', $form + ['captchaToken' => $c['token'], 'captchaAnswer' => 'abc'])->assertStatus(400);
    $this->postJson('/v1/public/applications', $form + ['captchaToken' => $c['token'], 'captchaAnswer' => (string) $answer])->assertOk();
    // Повтор того же токена (в том числе с верным ответом) не проходит.
    $this->postJson('/v1/public/applications', $form + ['captchaToken' => $c['token'], 'captchaAnswer' => $answer])->assertStatus(400);

    // Токен, подписанный с другим ответом, не подойдёт: «подогнать» ответ нельзя.
    [$nonce, $exp] = explode('.', $c['token']);
    $forged = "{$nonce}.{$exp}.".hash_hmac('sha256', "{$nonce}|{$exp}|".($answer + 1), 'wrong-key');
    $this->postJson('/v1/public/applications', $form + ['captchaToken' => $forged, 'captchaAnswer' => $answer + 1])->assertStatus(400);

    // Просроченный токен.
    $old = $this->getJson('/v1/public/captcha')->json();
    $this->travel(6)->minutes();
    $this->postJson('/v1/public/applications', $form + ['captchaToken' => $old['token'], 'captchaAnswer' => solveCaptcha($old['question'])])->assertStatus(400);
    $this->travelBack();

    // Регистрация и отзыв тоже требуют капчу.
    $reg = $this->getJson('/v1/public/captcha')->json();
    $this->postJson('/v1/auth/register', ['email' => 'new@test.local', 'password' => 'secret123', 'fullName' => 'Новый', 'captchaToken' => $reg['token'], 'captchaAnswer' => solveCaptcha($reg['question'])])->assertOk();
    $student = User::query()->where('email', 'new@test.local')->firstOrFail();
    (new Enrollment)->forceFill(['user_id' => $student->id, 'course_id' => $course->id])->save();
    $this->postJson("/v1/courses/{$course->id}/reviews", ['rating' => 5, 'text' => 'Хороший курс, всё понятно'], bearer($student))->assertStatus(400);
    $r = $this->getJson('/v1/public/captcha')->json();
    $this->postJson("/v1/courses/{$course->id}/reviews", ['rating' => 5, 'text' => 'Хороший курс, всё понятно', 'captchaToken' => $r['token'], 'captchaAnswer' => solveCaptcha($r['question'])], bearer($student))->assertOk();
});

it('ограничение частоты: формы — 5 в минуту с одного адреса, дальше 429 (в тестах лимит поднят, здесь возвращён)', function () {
    \Illuminate\Support\Facades\RateLimiter::for('public-form', fn ($request) => \Illuminate\Cache\RateLimiting\Limit::perMinute(5)->by('public-form:'.$request->ip()));
    $body = ['name' => 'Гость', 'email' => 'g@test.local', 'text' => 'Вопрос'];
    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/v1/public/support/tickets', $body)->assertOk();
    }
    $this->postJson('/v1/public/support/tickets', $body)->assertStatus(429);
});

it('контакты: данные центра отдаются без входа', function () {
    $this->getJson('/v1/public/contacts')->assertOk()->assertJsonStructure(['name', 'email', 'phone', 'address', 'hours']);
});
