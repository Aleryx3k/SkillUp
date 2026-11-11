<?php

use App\Models\Notification;
use App\Models\User;
use App\Models\Webinar;
use App\Models\WebinarAttendance;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/*
 * Блок 2.8 (HTTP-часть): вебинары. Перенос backend/tests/webinars.test.ts + осознанные отличия (R5, R6).
 * Хелперы makeCourseWithLessons, enrollUser — в CoursesTest.php.
 */

beforeEach(fn () => Storage::fake('skillup'));

/** Курс, вебинар ведущего, записанный студент. */
function webinarSetup(): array
{
    $teacher = User::factory()->teacher()->create(['full_name' => 'Ведущий']);
    [$course] = makeCourseWithLessons($teacher, 1);
    $student = User::factory()->create(['full_name' => 'Слушатель']);
    enrollUser($student, $course);
    $webinar = (new Webinar)->forceFill([
        'course_id' => $course->id, 'teacher_id' => $teacher->id, 'title' => 'Вебинар', 'room_name' => 'skillup-'.bin2hex(random_bytes(6)),
        'start_time' => now()->addDay(), 'end_time' => now()->addDay()->addHour(),
    ]);
    $webinar->save();

    return [$teacher, $course, $student, $webinar];
}

it('создание вебинара: владелец и админ; комната, уведомление записанным; студент 403, чужой преподаватель 403, без токена 401', function () {
    $teacher = User::factory()->teacher()->create();
    [$course] = makeCourseWithLessons($teacher, 0);
    $student = User::factory()->create();
    enrollUser($student, $course);
    $body = ['courseId' => $course->id, 'title' => '  Разбор  ', 'startTime' => '2026-12-01T10:00:00Z', 'endTime' => '2026-12-01T11:00:00Z'];

    $res = $this->postJson('/v1/webinars', $body, bearer($teacher))->assertOk();
    expect($res->json())->toMatchArray(['courseId' => $course->id, 'teacherId' => $teacher->id, 'title' => 'Разбор', 'isLive' => false, 'recordingS3Key' => null, 'startTime' => '2026-12-01T10:00:00.000Z', 'endTime' => '2026-12-01T11:00:00.000Z'])
        ->and($res->json('roomName'))->toMatch('/^skillup-[0-9a-f]{12}$/')
        ->and(array_keys($res->json()))->toEqualCanonicalizing(['id', 'courseId', 'teacherId', 'title', 'roomName', 'startTime', 'endTime', 'isLive', 'recordingS3Key']);
    $note = Notification::query()->where('user_id', $student->id)->first();
    expect($note)->type->toBe('WEBINAR_NEW')->title->toBe('Новый вебинар: Разбор')->body->toBe('Начало: 01.12.2026, 13:00:00')->link->toBe("/webinars/{$res->json('id')}")
        ->and(Notification::query()->where('user_id', $teacher->id)->count())->toBe(0);

    $this->postJson('/v1/webinars', $body, bearer(User::factory()->admin()->create()))->assertOk();
    $this->postJson('/v1/webinars', $body, bearer($student))->assertStatus(403);
    $this->postJson('/v1/webinars', $body, bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson('/v1/webinars', $body)->assertStatus(401);
});

it('создание вебинара: мусор, неверные даты, окончание раньше начала — 400; нет курса 404', function () {
    $teacher = User::factory()->teacher()->create();
    [$course] = makeCourseWithLessons($teacher, 0);
    $ok = ['courseId' => $course->id, 'title' => 'В', 'startTime' => '2026-12-01T10:00:00Z', 'endTime' => '2026-12-01T11:00:00Z'];

    foreach ([['title' => ''], ['title' => 5], ['title' => str_repeat('я', 256)], ['courseId' => 5], ['startTime' => 'завтра'], ['endTime' => null], ['endTime' => '2026-12-01T10:00:00Z'], ['endTime' => '2026-12-01T09:00:00Z'], ['startTime' => '0000-00-00']] as $bad) {
        $this->postJson('/v1/webinars', $bad + $ok, bearer($teacher))->assertStatus(400);
    }
    $this->postJson('/v1/webinars', ['courseId' => '00000000-0000-4000-8000-000000000000'] + $ok, bearer($teacher))->assertStatus(404);
    expect(Webinar::query()->count())->toBe(0);
});

it('список: только доступные вебинары (свои, курсов с записью; администратор — все), без записи пусто', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    [, , , $foreign] = webinarSetup();

    $mine = $this->getJson('/v1/webinars', bearer($student))->assertOk();
    expect(array_column($mine->json(), 'id'))->toBe([$webinar->id])
        ->and($mine->json('0.course'))->toBe(['title' => $webinar->course->title])
        ->and($mine->json('0.teacher'))->toBe(['fullName' => 'Ведущий']);
    expect(array_column($this->getJson('/v1/webinars', bearer($teacher))->json(), 'id'))->toBe([$webinar->id]);
    expect(array_column($this->getJson('/v1/webinars', bearer(User::factory()->admin()->create()))->json(), 'id'))->toEqualCanonicalizing([$webinar->id, $foreign->id]);
    $this->getJson('/v1/webinars', bearer(User::factory()->create()))->assertOk()->assertExactJson([]);
});

it('детали: нет вебинара 404; чужой студент и чужой преподаватель 403; участник без права модерации, ведущий с правом', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $url = "/v1/webinars/{$webinar->id}";

    $this->getJson($url)->assertStatus(401);
    $this->getJson('/v1/webinars/00000000-0000-4000-8000-000000000000', bearer($student))->assertStatus(404)->assertExactJson(['error' => 'Вебинар не найден']);
    $this->getJson($url, bearer(User::factory()->create()))->assertStatus(403)->assertExactJson(['error' => 'Нет доступа к вебинару']);
    $this->getJson($url, bearer(User::factory()->teacher()->create()))->assertStatus(403);

    $s = $this->getJson($url, bearer($student))->assertOk();
    expect($s->json())->toMatchArray(['id' => $webinar->id, 'canModerate' => false, 'maxAttendees' => 500, 'activeAttendees' => 0, 'recordingUrl' => null])
        ->and($s->json('course'))->toBe(['title' => $webinar->course->title])
        ->and(array_keys($s->json()))->toEqualCanonicalizing(['id', 'courseId', 'teacherId', 'title', 'roomName', 'startTime', 'endTime', 'isLive', 'recordingS3Key', 'course', 'teacher', 'recordingUrl', 'activeAttendees', 'maxAttendees', 'canModerate']);
    $this->getJson($url, bearer($teacher))->assertOk()->assertJsonPath('canModerate', true);
    $this->getJson($url, bearer(User::factory()->admin()->create()))->assertOk()->assertJsonPath('canModerate', true);
});

it('Jitsi-токен: при JITSI_TOKEN=true выдаётся подписанный JWT на 4 часа, при false — пустая строка; чужой 403', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $url = "/v1/webinars/{$webinar->id}/token";

    // По умолчанию (JITSI_TOKEN=false для автономного WebRTC и публичных инстансов) токен не требуется.
    config(['skillup.jitsi.token' => false, 'skillup.jitsi.domain' => 'meet.ffmuc.net']);
    $noTok = $this->getJson($url, bearer($student))->assertOk();
    expect($noTok->json())->toMatchArray(['token' => '', 'roomName' => $webinar->room_name, 'domain' => 'meet.ffmuc.net', 'isTeacher' => false, 'recordingUrl' => null, 'isLive' => false]);

    // При включённой JWT-проверке (JITSI_TOKEN=true) выдаётся HS256-токен.
    config(['skillup.jitsi.token' => true, 'skillup.jitsi.domain' => 'meet.jit.si']);
    $res = $this->getJson($url, bearer($student))->assertOk();
    expect($res->json())->toMatchArray(['roomName' => $webinar->room_name, 'domain' => 'meet.jit.si', 'isTeacher' => false, 'recordingUrl' => null, 'isLive' => false]);
    $claims = fn (string $jwt) => json_decode(base64_decode(strtr(explode('.', $jwt)[1], '-_', '+/')), true);
    $c = $claims($res->json('token'));
    expect($c)->toMatchArray(['aud' => 'jitsi', 'iss' => 'skillup_edu', 'sub' => 'meet.jit.si', 'room' => $webinar->room_name, 'moderator' => false])
        ->and($c['exp'] - $c['iat'])->toBe(4 * 3600)
        ->and($c['context']['user'])->toBe(['id' => $student->id, 'name' => 'Слушатель', 'email' => $student->email, 'avatar' => ''])
        ->and($c['context']['features'])->toBe(['recording' => 'false', 'livestreaming' => 'false', 'screenSharing' => 'false']);
    // Подпись проверяется общим секретом.
    [$h, $p, $sig] = explode('.', $res->json('token'));
    expect(rtrim(strtr(base64_encode(hash_hmac('sha256', "{$h}.{$p}", 'jitsi_secret_key', true)), '+/', '-_'), '='))->toBe($sig);

    $t = $this->getJson($url, bearer($teacher))->assertOk();
    expect($t->json('isTeacher'))->toBeTrue()->and($claims($t->json('token'))['moderator'])->toBeTrue()->and($claims($t->json('token'))['context']['features']['screenSharing'])->toBe('true');
    $this->getJson($url, bearer(User::factory()->create()))->assertStatus(403);
    $this->getJson('/v1/webinars/00000000-0000-4000-8000-000000000000/token', bearer($student))->assertStatus(404);
});

it('эфир: ведущий и админ включают и выключают, не-булево значение — 400 без изменения эфира; студент, чужой преподаватель 403; нет вебинара 404', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $url = "/v1/webinars/{$webinar->id}/live";

    $this->postJson($url, ['isLive' => true], bearer($teacher))->assertOk()->assertJsonPath('isLive', true);
    $this->postJson($url, ['isLive' => 'true'], bearer($teacher))->assertStatus(400); // раньше молча выключало эфир
    expect($webinar->fresh()->is_live)->toBeTrue();
    $this->postJson($url, ['isLive' => false], bearer($teacher))->assertOk()->assertJsonPath('isLive', false);
    $this->postJson($url, ['isLive' => true], bearer(User::factory()->admin()->create()))->assertOk()->assertJsonPath('isLive', true);
    $this->postJson($url, ['isLive' => false], bearer($student))->assertStatus(403);
    $this->postJson($url, ['isLive' => false], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->postJson('/v1/webinars/00000000-0000-4000-8000-000000000000/live', [], bearer($teacher))->assertStatus(404);
});

// ---------------------------------------------------------------- посещаемость

it('посещаемость: первый вход 201, повторный 200; heartbeat накапливает не больше 120 с за шаг; выход фиксирует время; чужой 403', function () {
    [, , $student, $webinar] = webinarSetup();
    // Время засчитывается только внутри окна вебинара (15 мин до начала — 30 мин после окончания).
    $webinar->forceFill(['start_time' => now()->subMinutes(10), 'end_time' => now()->addMinutes(50)])->save();
    $url = "/v1/webinars/{$webinar->id}/attendance";

    $first = $this->postJson($url, [], bearer($student))->assertStatus(201);
    expect($first->json('durationSec'))->toBe(0);
    $row = WebinarAttendance::query()->where('webinar_id', $webinar->id)->first();
    $row->forceFill(['last_seen_at' => now()->subSeconds(30)])->save();
    $beat = $this->postJson($url, [], bearer($student))->assertOk();
    expect($beat->json('attendanceId'))->toBe($first->json('attendanceId'))->and($beat->json('durationSec'))->toBeGreaterThanOrEqual(29)->toBeLessThanOrEqual(31);

    // «Зависшая вкладка»: между отметками прошёл час, засчитывается не больше 120 секунд.
    $row->refresh()->forceFill(['last_seen_at' => now()->subHour(), 'duration_sec' => 0])->save();
    expect($this->postJson($url, [], bearer($student))->assertOk()->json('durationSec'))->toBe(120);

    $row->refresh()->forceFill(['last_seen_at' => now()->subSeconds(10)])->save();
    $leave = $this->postJson("{$url}/leave", [], bearer($student))->assertOk();
    expect($leave->json('ok'))->toBeTrue()->and($leave->json('durationSec'))->toBeGreaterThanOrEqual(129)->and($row->refresh()->left_at)->not->toBeNull()
        ->and(WebinarAttendance::query()->count())->toBe(1);
    // Повторный вход снимает отметку «ушёл».
    $this->postJson($url, [], bearer($student))->assertOk();
    expect($row->refresh()->left_at)->toBeNull();

    $this->postJson($url, [], bearer(User::factory()->create()))->assertStatus(403);
    $this->postJson('/v1/webinars/00000000-0000-4000-8000-000000000000/attendance', [], bearer($student))->assertStatus(404);
    $this->postJson("/v1/webinars/{$webinar->id}/attendance/leave", [], bearer(User::factory()->create()))->assertOk()->assertExactJson(['ok' => true]);
});

it('решение владельца: время вне окна вебинара не засчитывается — до начала, после окончания и вне 15 минут до / 30 минут после', function () {
    [, , $student, $webinar] = webinarSetup();
    $url = "/v1/webinars/{$webinar->id}/attendance";
    $this->postJson($url, [], bearer($student))->assertStatus(201);
    $row = WebinarAttendance::query()->where('webinar_id', $webinar->id)->first();

    // До начала: webinarSetup() ставит вебинар на завтра.
    $row->forceFill(['last_seen_at' => now()->subSeconds(30)])->save();
    expect($this->postJson($url, [], bearer($student))->assertOk()->json('durationSec'))->toBe(0);

    // Окно закрылось 10 минут назад (вебинар окончился 40 минут назад, хвост 30 минут).
    $webinar->forceFill(['start_time' => now()->subHour(), 'end_time' => now()->subMinutes(40)])->save();
    $row->refresh()->forceFill(['last_seen_at' => now()->subSeconds(30)])->save();
    expect($this->postJson($url, [], bearer($student))->assertOk()->json('durationSec'))->toBe(0);

    // Внутри 30-минутного хвоста после окончания: засчитываются ~30 секунд.
    $webinar->forceFill(['end_time' => now()->subMinutes(10)])->save();
    $row->refresh()->forceFill(['last_seen_at' => now()->subSeconds(30)])->save();
    expect($this->postJson($url, [], bearer($student))->assertOk()->json('durationSec'))->toBeGreaterThanOrEqual(29)->toBeLessThanOrEqual(31);
});

it('посещаемость: лимит 500 активных зрителей не касается ведущего; параллельные первые входы не дублируют строку', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $rows = [];
    for ($i = 0; $i < 500; $i++) {
        $u = User::factory()->create();
        $rows[] = ['id' => (string) \App\Support\Uuid7::make(), 'webinar_id' => $webinar->id, 'user_id' => $u->id, 'joined_at' => now()->format('Y-m-d H:i:s.v'), 'last_seen_at' => now()->format('Y-m-d H:i:s.v'), 'duration_sec' => 0];
    }
    DB::table('webinar_attendance')->insert($rows);

    $this->postJson("/v1/webinars/{$webinar->id}/attendance", [], bearer($student))->assertStatus(409)->assertJsonPath('error', 'Вебинар заполнен (лимит 500 зрителей)');
    $this->postJson("/v1/webinars/{$webinar->id}/attendance", [], bearer($teacher))->assertStatus(201);
    // Ушедшие и давно не отмечавшиеся не занимают места.
    DB::table('webinar_attendance')->where('user_id', '!=', $teacher->id)->limit(5)->update(['left_at' => now()->format('Y-m-d H:i:s.v')]);
    $this->postJson("/v1/webinars/{$webinar->id}/attendance", [], bearer($student))->assertStatus(201);
    expect(WebinarAttendance::query()->where('user_id', $student->id)->count())->toBe(1);
});

it('отчёт: ведущий и админ получают участников и сводку; студент и чужой преподаватель 403; нет вебинара 404', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $second = User::factory()->create(['full_name' => 'Второй']);
    enrollUser($second, $webinar->course);
    $mk = fn (User $u, int $sec) => (new WebinarAttendance)->forceFill(['webinar_id' => $webinar->id, 'user_id' => $u->id, 'joined_at' => now(), 'last_seen_at' => now(), 'duration_sec' => $sec])->save();
    $mk($student, 1800);
    $mk($second, 0);
    $url = "/v1/webinars/{$webinar->id}/report";

    $res = $this->getJson($url, bearer($teacher))->assertOk();
    expect($res->json('summary'))->toBe(['invited' => 2, 'totalParticipants' => 2, 'attendedCount' => 1, 'avgDurationSec' => 900, 'maxDurationSec' => 1800, 'totalHours' => 0.5])
        ->and(array_column($res->json('participants'), 'fullName'))->toBe(['Слушатель', 'Второй'])
        ->and(array_keys($res->json('participants.0')))->toEqualCanonicalizing(['userId', 'fullName', 'email', 'role', 'joinedAt', 'leftAt', 'durationSec', 'attended'])
        ->and($res->json('participants.0.attended'))->toBeTrue()->and($res->json('participants.1.attended'))->toBeFalse()
        ->and(array_keys($res->json('webinar')))->toEqualCanonicalizing(['id', 'title', 'startTime', 'endTime', 'isLive']);
    $this->getJson($url, bearer(User::factory()->admin()->create()))->assertOk();
    $this->getJson($url, bearer($student))->assertStatus(403);
    $this->getJson($url, bearer(User::factory()->teacher()->create()))->assertStatus(403)->assertExactJson(['error' => 'Отчёт доступен только ведущему вебинара']);
    $this->getJson('/v1/webinars/00000000-0000-4000-8000-000000000000/report', bearer($teacher))->assertStatus(404);
    // Пустой вебинар: нули, без деления на ноль.
    [, , , $empty] = webinarSetup();
    $this->getJson("/v1/webinars/{$empty->id}/report", bearer($empty->teacher ?? User::query()->find($empty->teacher_id)))->assertOk()
        ->assertJsonPath('summary', ['invited' => 1, 'totalParticipants' => 0, 'attendedCount' => 0, 'avgDurationSec' => 0, 'maxDurationSec' => 0, 'totalHours' => 0]);
});

// ---------------------------------------------------------------- опрос и история чата

it('опрос: пустой до голосования; голос меняет проценты, повторный перезаписывает; мусор 400; посторонний 403', function () {
    [, , $student, $webinar] = webinarSetup();
    $second = User::factory()->create();
    enrollUser($second, $webinar->course);
    $url = "/v1/webinars/{$webinar->id}/poll";

    $this->getJson($url, bearer($student))->assertOk()->assertExactJson(['options' => ['Да, понятно', 'Частично', 'Нужен разбор'], 'counts' => [0, 0, 0], 'total' => 0, 'percentages' => [0, 0, 0], 'myVote' => null]);
    expect($this->postJson($url, ['optionIndex' => 0], bearer($student))->assertOk()->json())->toMatchArray(['counts' => [1, 0, 0], 'total' => 1, 'percentages' => [100, 0, 0], 'myVote' => 0]);
    $r = $this->postJson($url, ['optionIndex' => '2'], bearer($second))->assertOk();
    expect($r->json('counts'))->toBe([1, 0, 1])->and($r->json('percentages'))->toBe([50, 0, 50])->and($r->json('myVote'))->toBe(2);
    // Повторное голосование перезаписывает выбор.
    expect($this->postJson($url, ['optionIndex' => 1], bearer($student))->json('counts'))->toBe([0, 1, 1]);
    expect($this->getJson($url, bearer($student))->json('myVote'))->toBe(1);

    foreach ([-1, 3, 1.5, 'abc', [1], '1x'] as $bad) {
        expect($this->postJson($url, ['optionIndex' => $bad], bearer($student))->status())->toBe(400, json_encode($bad));
    }
    // Как Number(x) в JS: null, false и пустая строка — это 0, то есть первый вариант; отсутствие поля — NaN, ошибка.
    foreach ([null, false, ''] as $zero) {
        expect($this->postJson($url, ['optionIndex' => $zero], bearer($student))->assertOk()->json('myVote'))->toBe(0);
    }
    $this->postJson($url, ['optionIndex' => 2], bearer($student))->assertOk();
    $this->postJson($url, [], bearer($student))->assertStatus(400)->assertExactJson(['error' => 'Некорректный вариант ответа']);
    expect($this->getJson($url, bearer($student))->json('myVote'))->toBe(2);
    $outsider = User::factory()->create();
    $this->getJson($url, bearer($outsider))->assertStatus(403);
    $this->postJson($url, ['optionIndex' => 0], bearer($outsider))->assertStatus(403);
    expect(DB::table('webinar_poll_votes')->count())->toBe(2);
});

it('история чата: участникам с текстом, удалённое — без текста; по времени; не больше 300; чужим 403', function () {
    [, , $student, $webinar] = webinarSetup();
    $mk = fn (string $text, int $ago, bool $deleted = false) => DB::table('webinar_messages')->insert([
        'id' => (string) \App\Support\Uuid7::make(), 'webinar_id' => $webinar->id, 'user_id' => $student->id, 'author_name' => 'Слушатель', 'role' => 'STUDENT', 'text' => $text,
        'created_at' => now()->subSeconds($ago)->format('Y-m-d H:i:s.v'), 'deleted_at' => $deleted ? now()->format('Y-m-d H:i:s.v') : null,
    ]);
    $mk('Второе', 10);
    $mk('Первое', 20);
    $mk('Скрытое', 5, true);
    $url = "/v1/webinars/{$webinar->id}/messages";

    $res = $this->getJson($url, bearer($student))->assertOk();
    expect(array_column($res->json(), 'text'))->toBe(['Первое', 'Второе', null])
        ->and(array_keys($res->json('0')))->toEqualCanonicalizing(['id', 'from', 'role', 'text', 'at', 'deleted'])
        ->and(array_column($res->json(), 'deleted'))->toBe([false, false, true])
        ->and($res->json('0.from'))->toBe('Слушатель')->and($res->json('0.at'))->toMatch('/Z$/');
    $this->getJson($url, bearer(User::factory()->create()))->assertStatus(403);
    for ($i = 0; $i < 310; $i++) {
        $mk("m{$i}", 1000 + $i);
    }
    expect($this->getJson($url, bearer($student))->json())->toHaveCount(300);
});

// ---------------------------------------------------------------- запись

it('запись: ведущий загружает (только видео и аудио), участник получает подписанную ссылку, замена удаляет старый файл; студент и чужой 403', function () {
    config(['skillup.media.ffprobe' => 'нет-такого-ffprobe']); // здесь файлы-заглушки: проверка содержимого отключена (она в отдельном тесте ниже)
    [$teacher, , $student, $webinar] = webinarSetup();
    $up = fn (User $u, string $name, string $content = 'видео') => $this->post("/v1/webinars/{$webinar->id}/recording", ['file' => UploadedFile::fake()->createWithContent($name, $content)], bearer($u) + ['Accept' => 'application/json']);

    $up($student, 'r.mp4')->assertStatus(403);
    $up(User::factory()->teacher()->create(), 'r.mp4')->assertStatus(403);
    $res = $up($teacher, 'Запись 1.MP4')->assertOk();
    expect($res->json('key'))->toBe("recordings/{$webinar->id}.mp4")->and($res->json('recordingUrl'))->toStartWith("/storage/recordings/{$webinar->id}.mp4?")->toContain('signature=')
        ->and(Storage::disk('skillup')->exists("recordings/{$webinar->id}.mp4"))->toBeTrue()
        ->and($webinar->refresh()->recording_s3_key)->toBe("recordings/{$webinar->id}.mp4");

    $link = $this->getJson("/v1/webinars/{$webinar->id}/recording", bearer($student))->assertOk()->json('recordingUrl');
    expect($link)->toContain('signature=');
    $this->get($link)->assertOk();
    $this->get("/storage/recordings/{$webinar->id}.mp4", bearer($student))->assertOk();
    $this->get("/storage/recordings/{$webinar->id}.mp4", bearer(User::factory()->create()))->assertStatus(403);
    $this->getJson("/v1/webinars/{$webinar->id}/recording", bearer(User::factory()->create()))->assertStatus(403);

    // Замена: расширение меняется, прежний файл удаляется.
    $up($teacher, 'новая.webm')->assertOk();
    expect(Storage::disk('skillup')->allFiles())->toBe(["recordings/{$webinar->id}.webm"]);

    $up($teacher, 'script.php')->assertStatus(400);
    $up($teacher, 'пустая.mp4', '')->assertStatus(400)->assertExactJson(['error' => 'Файл записи пустой']);
    $up($teacher, 'старая.avi')->assertOk();
    $up($teacher, 'notes.txt')->assertStatus(400)->assertSee('видео- или аудиофайлом');
    $this->post("/v1/webinars/{$webinar->id}/recording", [], bearer($teacher) + ['Accept' => 'application/json'])->assertStatus(400)->assertExactJson(['error' => 'Файл записи не загружен']);
    $this->post('/v1/webinars/00000000-0000-4000-8000-000000000000/recording', ['file' => UploadedFile::fake()->createWithContent('a.mp4', 'x')], bearer($teacher) + ['Accept' => 'application/json'])->assertStatus(404);
});

it('запись: удаление — ведущий и админ; ссылка исчезает, файл удалён; студент и чужой 403', function () {
    config(['skillup.media.ffprobe' => 'нет-такого-ffprobe']);
    [$teacher, , $student, $webinar] = webinarSetup();
    $this->post("/v1/webinars/{$webinar->id}/recording", ['file' => UploadedFile::fake()->createWithContent('a.mp3', 'x')], bearer($teacher) + ['Accept' => 'application/json'])->assertOk();

    $this->deleteJson("/v1/webinars/{$webinar->id}/recording", [], bearer($student))->assertStatus(403);
    $this->deleteJson("/v1/webinars/{$webinar->id}/recording", [], bearer(User::factory()->teacher()->create()))->assertStatus(403);
    $this->deleteJson("/v1/webinars/{$webinar->id}/recording", [], bearer($teacher))->assertOk()->assertExactJson(['ok' => true]);
    expect(Storage::disk('skillup')->allFiles())->toBe([])->and($this->getJson("/v1/webinars/{$webinar->id}/recording", bearer($student))->assertOk()->json('recordingUrl'))->toBeNull();
    $this->deleteJson("/v1/webinars/{$webinar->id}/recording", [], bearer(User::factory()->admin()->create()))->assertOk();
    $this->deleteJson('/v1/webinars/00000000-0000-4000-8000-000000000000/recording', [], bearer($teacher))->assertStatus(404);
});

// ---------------------------------------------------------------- исправления по ревью блока 2.8 (HTTP)

it('владелец курса — ведущий и для вебинара, который создал администратор', function () {
    $owner = User::factory()->teacher()->create();
    [$course] = makeCourseWithLessons($owner, 0);
    $admin = User::factory()->admin()->create();
    $body = ['courseId' => $course->id, 'title' => 'От админа', 'startTime' => '2026-12-01T10:00:00Z', 'endTime' => '2026-12-01T11:00:00Z'];
    $id = $this->postJson('/v1/webinars', $body, bearer($admin))->assertOk()->json('id');

    $this->getJson("/v1/webinars/{$id}", bearer($owner))->assertOk()->assertJsonPath('canModerate', true);
    $this->getJson("/v1/webinars/{$id}/report", bearer($owner))->assertOk();
    $this->postJson("/v1/webinars/{$id}/live", ['isLive' => true], bearer($owner))->assertOk();
    expect(array_column($this->getJson('/v1/webinars', bearer($owner))->json(), 'id'))->toBe([$id]);
    $this->getJson("/v1/webinars/{$id}", bearer(User::factory()->teacher()->create()))->assertStatus(403);
});

it('после выхода heartbeat не прибавляет время отсутствия', function () {
    [, , $student, $webinar] = webinarSetup();
    $url = "/v1/webinars/{$webinar->id}/attendance";
    $this->postJson($url, [], bearer($student))->assertStatus(201);
    WebinarAttendance::query()->where('webinar_id', $webinar->id)->update(['last_seen_at' => now()->subSeconds(40)]);
    $this->postJson("{$url}/leave", [], bearer($student))->assertOk();
    $afterLeave = WebinarAttendance::query()->where('webinar_id', $webinar->id)->value('duration_sec');

    WebinarAttendance::query()->where('webinar_id', $webinar->id)->update(['last_seen_at' => now()->subSeconds(90)]);
    expect($this->postJson($url, [], bearer($student))->assertOk()->json('durationSec'))->toBe($afterLeave);
});

it('параллельные замены записи не оставляют файлов-сирот: остаётся только текущий', function () {
    config(['skillup.media.ffprobe' => 'нет-такого-ffprobe']); // файлы-заглушки: проверка содержимого здесь не предмет теста
    [$teacher, , , $webinar] = webinarSetup();
    foreach (['a.mp4', 'b.webm', 'c.m4a', 'd.mp3'] as $name) {
        $this->post("/v1/webinars/{$webinar->id}/recording", ['file' => UploadedFile::fake()->createWithContent($name, 'x')], bearer($teacher) + ['Accept' => 'application/json'])->assertOk();
    }
    // Остатки прежних загрузок (как после параллельных запросов) убираются при следующей замене и при удалении.
    Storage::disk('skillup')->put("recordings/{$webinar->id}.mp4", 'сирота');
    Storage::disk('skillup')->put("recordings/{$webinar->id}.ogg", 'сирота');
    $this->post("/v1/webinars/{$webinar->id}/recording", ['file' => UploadedFile::fake()->createWithContent('e.wav', 'x')], bearer($teacher) + ['Accept' => 'application/json'])->assertOk();
    expect(Storage::disk('skillup')->allFiles())->toBe(["recordings/{$webinar->id}.wav"]);

    Storage::disk('skillup')->put("recordings/{$webinar->id}.mp3", 'сирота');
    $this->deleteJson("/v1/webinars/{$webinar->id}/recording", [], bearer($teacher))->assertOk();
    expect(Storage::disk('skillup')->allFiles())->toBe([]);
});

it('безопасность (находка тестировщика): запись проверяется по содержимому — текст под именем .mp4 отклоняется, настоящее видео и аудио принимаются', function () {
    if (! \App\Services\VideoPipeline::available('ffmpeg') || ! \App\Services\VideoPipeline::available('ffprobe')) {
        $this->markTestSkipped('нужны ffmpeg и ffprobe');
    }
    [$teacher, , , $webinar] = webinarSetup();
    $send = fn (UploadedFile $f) => $this->post("/v1/webinars/{$webinar->id}/recording", ['file' => $f], bearer($teacher) + ['Accept' => 'application/json']);
    $tmp = sys_get_temp_dir().DIRECTORY_SEPARATOR.'skillup-rec-'.getmypid();
    @mkdir($tmp);
    $make = function (string $name, array $args) use ($tmp): string {
        $path = $tmp.DIRECTORY_SEPARATOR.$name;
        (new \Symfony\Component\Process\Process(array_merge(['ffmpeg', '-nostdin', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1'], $args, [$path]), null, null, null, 60))->run();

        return $path;
    };

    $send(UploadedFile::fake()->createWithContent('fake.mp4', 'это просто текст, а не видео'))->assertStatus(400)->assertExactJson(['error' => 'Файл не распознан как видео или аудио']);
    $send(UploadedFile::fake()->createWithContent('lecture', "\x89PNG\r\n\x1a\nнет"))->assertStatus(400);
    expect($webinar->fresh()->recording_s3_key)->toBeNull();

    $mp3 = $make('ok.mp3', ['-c:a', 'libmp3lame']);
    $send(new UploadedFile($mp3, 'ok.mp3', 'audio/mpeg', null, true))->assertOk();
    $wav = $make('ok.wav', []);
    $send(new UploadedFile($wav, 'ok.wav', 'audio/wav', null, true))->assertOk();
    expect($webinar->fresh()->recording_s3_key)->toBe("recordings/{$webinar->id}.wav");
    array_map('unlink', glob($tmp.DIRECTORY_SEPARATOR.'*'));
    @rmdir($tmp);
});

it('находка тестировщика: эфир принимает только true или false — иначе 400, а не молчаливое выключение', function () {
    [$teacher, , , $webinar] = webinarSetup();
    $webinar->forceFill(['is_live' => true])->save();
    foreach (['true', 1, null, 'yes'] as $bad) {
        $this->postJson("/v1/webinars/{$webinar->id}/live", ['isLive' => $bad], bearer($teacher))->assertStatus(400);
    }
    $this->postJson("/v1/webinars/{$webinar->id}/live", [], bearer($teacher))->assertStatus(400);
    expect($webinar->fresh()->is_live)->toBeTrue(); // эфир не выключился от кривого запроса
    $this->postJson("/v1/webinars/{$webinar->id}/live", ['isLive' => false], bearer($teacher))->assertOk();
    expect($webinar->fresh()->is_live)->toBeFalse();
});
