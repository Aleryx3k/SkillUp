<?php

use App\Models\User;
use App\Models\WebinarMessage;
use App\Services\Chat\ChatConnection;
use App\Services\Chat\WebinarHub;
use App\Support\JwtTokens;

/*
 * Блок 2.8 (WebSocket-чат): перенос backend/tests/webinarHub.test.ts. Хаб проверяется без сокетов:
 * подключение — это ChatConnection с функцией, складывающей исходящие сообщения в массив.
 * Хелперы webinarSetup — в WebinarsTest.php.
 */

/** Участник тестового чата: подключение и всё, что ему пришло. */
function chatClient(WebinarHub $hub): object
{
    $client = new class
    {
        public array $messages = [];

        public ChatConnection $conn;

        public function of(string $type, ?callable $where = null): array
        {
            return array_values(array_filter($this->messages, fn ($m) => $m['type'] === $type && ($where === null || $where($m))));
        }

        public function last(string $type): ?array
        {
            $all = $this->of($type);

            return $all === [] ? null : end($all);
        }
    };
    $client->conn = $hub->connect(function (string $raw) use ($client) {
        $client->messages[] = json_decode($raw, true);
    });

    return $client;
}

function say(WebinarHub $hub, object $client, array $payload): void
{
    $hub->onMessage($client->conn, json_encode($payload, JSON_UNESCAPED_UNICODE));
}

function joined(WebinarHub $hub, string $room, ?User $user = null, ?string $name = null): object
{
    $client = chatClient($hub);
    $join = ['type' => 'join', 'room' => $room];
    if ($user) {
        $join['token'] = (string) substr(bearer($user)['Authorization'], 7);
    }
    if ($name !== null) {
        $join['name'] = $name;
    }
    say($hub, $client, $join);

    return $client;
}

function rtcJoined(WebinarHub $hub, string $room, ?User $user = null, ?string $name = null): object
{
    $client = chatClient($hub);
    $join = ['type' => 'join', 'room' => $room, 'kind' => 'rtc'];
    if ($user) {
        $join['token'] = (string) substr(bearer($user)['Authorization'], 7);
    }
    if ($name !== null) {
        $join['name'] = $name;
    }
    say($hub, $client, $join);

    return $client;
}

function newHub(?Closure $clock = null): WebinarHub
{
    return new WebinarHub(app(JwtTokens::class), $clock);
}

it('join с токеном: имя и роль берутся из БД, presence и roster показывают участников', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();

    $t = joined($hub, $webinar->room_name, $teacher);
    $first = $t->last('presence');
    expect($first['count'])->toBe(1)->and($first['users'][0])->toBe(['id' => $teacher->id, 'name' => 'Ведущий', 'role' => 'TEACHER']);

    $s = joined($hub, $webinar->room_name, $student);
    $roster = $s->last('roster');
    expect($roster)->toBe(['type' => 'roster', 'room' => $webinar->room_name, 'online' => 2, 'muted' => [], 'banned' => [], 'hands' => []])
        ->and($t->last('presence')['count'])->toBe(2)
        ->and(collect($t->last('presence')['users'])->pluck('id')->sort()->values()->all())->toBe(collect([$teacher->id, $student->id])->sort()->values()->all());
});

it('роль в подписи токена не важна: админом не стать, права берутся из БД', function () {
    [, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $forged = signed(['id' => $student->id, 'role' => 'ADMIN', 'iat' => time(), 'exp' => time() + 600]);

    $s = chatClient($hub);
    say($hub, $s, ['type' => 'join', 'room' => $webinar->room_name, 'token' => $forged]);
    say($hub, $s, ['type' => 'mod', 'room' => $webinar->room_name, 'action' => 'mute', 'target' => 'x']);

    expect($s->last('presence')['users'][0]['role'])->toBe('STUDENT')
        ->and($s->last('error')['text'])->toBe('Нет прав модератора.');
});

it('недействительный токен (промежуточный 2FA, чужая подпись, мусор) — ошибка входа, а не молчаливый гость', function () {
    [, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $pending = app(JwtTokens::class)->issuePending($student);

    foreach ([$pending, signed(['id' => $student->id], 'other-secret-0123456789abcdef0123456789abcdef'), 'мусор', ['x'], 123] as $i => $token) {
        $c = chatClient($hub);
        say($hub, $c, ['type' => 'join', 'room' => $webinar->room_name, 'token' => $token, 'name' => "Г$i"]);
        expect($c->last('error')['text'])->toBe('Сессия истекла или токен недействителен: войдите в аккаунт заново.')->and($c->of('roster'))->toBe([]);
    }
    // Без токена вообще — по-прежнему гость с именем.
    $g = chatClient($hub);
    say($hub, $g, ['type' => 'join', 'room' => $webinar->room_name, 'name' => 'Гость Иван']);
    expect($g->last('roster'))->not->toBeNull();
});

it('гостей в комнате не больше 100: сто первый получает отказ, вошедший студент место находит', function () {
    [, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    for ($i = 0; $i < 100; $i++) {
        $c = $hub->connect(fn () => null);
        $hub->onMessage($c, json_encode(['type' => 'join', 'room' => $room, 'name' => "Г$i"]));
    }

    $guest = joined($hub, $room, null, 'лишний');
    expect($guest->last('error')['text'])->toBe('Гостевые места заняты: войдите в аккаунт.')->and($guest->of('roster'))->toBe([]);
    expect(joined($hub, $room, $student)->last('roster')['online'])->toBe(101);
});

it('гости только читают: имя обрезается до 80, пустое имя — «Гость», писать и просить слово нельзя', function () {
    [$teacher, , , $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);

    $g = joined($hub, $room, null, '  '.str_repeat('я', 100));
    joined($hub, $room, null, " \u{00A0} ");
    $users = $t->last('presence')['users'];
    expect(collect($users)->firstWhere('name', str_repeat('я', 80)))->toMatchArray(['id' => null, 'role' => 'STUDENT'])
        ->and(collect($users)->firstWhere('name', 'Гость'))->toMatchArray(['id' => null, 'role' => 'STUDENT']);

    say($hub, $g, ['type' => 'message', 'room' => $room, 'text' => 'я гость']);
    expect($g->last('error')['text'])->toBe('Гости только читают чат: войдите в аккаунт, чтобы писать.')
        ->and($t->of('chat'))->toBe([]);

    say($hub, $g, ['type' => 'hand', 'room' => $room]);
    expect($g->last('error')['text'])->toBe('Гости только читают чат: войдите в аккаунт, чтобы просить слово.')
        ->and($t->of('hand'))->toBe([]);

    say($hub, $g, ['type' => 'typing', 'room' => $room]);
    expect($t->of('typing'))->toBe([]);

    // Гость по-прежнему получает всё, что пишут остальные.
    say($hub, $t, ['type' => 'message', 'room' => $room, 'text' => 'привет']);
    expect($g->last('chat')['text'])->toBe('привет');
});

it('сообщение доходит до остальных, сохраняется и видно в истории; обрезка 2000 и пустой текст', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $now = 1000.0;
    $hub = newHub(function () use (&$now) { return $now; });
    $t = joined($hub, $webinar->room_name, $teacher);
    $s = joined($hub, $webinar->room_name, $student);

    say($hub, $s, ['type' => 'message', 'room' => $webinar->room_name, 'text' => "  Привет \u{00A0}"]);
    $got = $t->last('chat');
    expect($got)->toMatchArray(['type' => 'chat', 'room' => $webinar->room_name, 'from' => 'Слушатель', 'role' => 'STUDENT', 'text' => 'Привет'])
        ->and($got['at'])->toMatch('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/')
        ->and($s->last('chat')['id'])->toBe($got['id']);
    $row = WebinarMessage::query()->find($got['id']);
    expect($row)->text->toBe('Привет')->user_id->toBe($student->id)->author_name->toBe('Слушатель')->role->toBe('STUDENT');

    $history = $this->getJson("/v1/webinars/{$webinar->id}/messages", bearer($teacher))->assertOk();
    expect($history->json('0'))->toMatchArray(['id' => $got['id'], 'from' => 'Слушатель', 'text' => 'Привет', 'deleted' => false]);

    $before = count($t->of('chat'));
    foreach (['', '   ', null, false, [], ['a' => 1]] as $text) {
        say($hub, $s, ['type' => 'message', 'room' => $webinar->room_name, 'text' => $text]);
    }
    expect(count($t->of('chat')))->toBe($before);

    $now += 11; // пустые сообщения тоже считаются в лимит частоты, как в Node
    say($hub, $s, ['type' => 'message', 'room' => $webinar->room_name, 'text' => str_repeat('а', 2500)]);
    expect(mb_strlen($t->last('chat')['text']))->toBe(2000);
});

it('сообщения вне своей комнаты и до входа игнорируются', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    [, , , $other] = webinarSetup();
    $hub = newHub();
    $t = joined($hub, $webinar->room_name, $teacher);
    $s = joined($hub, $other->room_name, $student);
    $stranger = chatClient($hub);

    say($hub, $s, ['type' => 'message', 'room' => $webinar->room_name, 'text' => 'не должно пройти']);
    say($hub, $stranger, ['type' => 'message', 'room' => $webinar->room_name, 'text' => 'не должно пройти']);
    say($hub, $stranger, ['type' => 'typing', 'room' => $webinar->room_name]);
    say($hub, $s, ['type' => 'hand', 'room' => $webinar->room_name]);

    expect($t->of('chat'))->toBe([])->and($t->of('typing'))->toBe([])->and($t->of('hand'))->toBe([]);
});

it('typing рассылается остальным, но не отправителю', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $t = joined($hub, $webinar->room_name, $teacher);
    $s = joined($hub, $webinar->room_name, $student);

    say($hub, $s, ['type' => 'typing', 'room' => $webinar->room_name]);

    expect($t->last('typing'))->toBe(['type' => 'typing', 'room' => $webinar->room_name, 'from' => 'Слушатель'])->and($s->of('typing'))->toBe([]);
});

it('ограничение частоты: 6 сообщений за 10 секунд на участника, переподключение лимит не сбрасывает', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $now = 1000.0;
    $hub = newHub(function () use (&$now) { return $now; });
    $t = joined($hub, $webinar->room_name, $teacher);
    $s = joined($hub, $webinar->room_name, $student);

    for ($i = 0; $i < 10; $i++) {
        say($hub, $s, ['type' => 'message', 'room' => $webinar->room_name, 'text' => "rl-$i"]);
    }
    expect($t->of('chat'))->toHaveCount(6)
        ->and($s->of('error', fn ($m) => strpos($m['text'], 'Слишком часто') !== false))->toHaveCount(4);

    // Новое подключение того же пользователя в те же 10 секунд — лимит общий.
    $again = joined($hub, $webinar->room_name, $student);
    say($hub, $again, ['type' => 'message', 'room' => $webinar->room_name, 'text' => 'ещё']);
    expect($again->last('error')['text'])->toBe('Слишком часто. Подождите немного.');

    // Единственный участник вышел и вернулся (комната опустела): лимит сохраняется.
    $hub->close($again->conn);
    $hub->close($s->conn);
    $hub->close($t->conn);
    $back = joined($hub, $webinar->room_name, $student);
    say($hub, $back, ['type' => 'message', 'room' => $webinar->room_name, 'text' => 'после перезахода']);
    expect($back->last('error')['text'])->toBe('Слишком часто. Подождите немного.');

    $t2 = joined($hub, $webinar->room_name, $teacher);
    $now += 10.5;
    $again = $back;
    say($hub, $again, ['type' => 'message', 'room' => $webinar->room_name, 'text' => 'после паузы']);
    expect($t2->last('chat')['text'])->toBe('после паузы');
});

it('mute блокирует отправку, unmute возвращает; roster показывает приглушённых', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);
    $s = joined($hub, $room, $student);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $student->id]);
    expect($t->last('mod'))->toBe(['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $student->id, 'by' => 'Ведущий'])
        ->and($s->last('mod')['target'])->toBe($student->id);

    say($hub, $s, ['type' => 'message', 'room' => $room, 'text' => 'попробую написать']);
    expect($s->last('error')['text'])->toBe('Вы приглушены ведущим.')->and($t->of('chat'))->toBe([])
        ->and(joined($hub, $room, $teacher)->last('roster')['muted'])->toBe([$student->id]);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'unmute', 'target' => $student->id]);
    say($hub, $s, ['type' => 'message', 'room' => $room, 'text' => 'снова пишу']);
    expect($t->last('chat')['text'])->toBe('снова пишу');
});

it('ban не пускает в комнату, unban возвращает; бан гостя — по имени', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);
    $s = joined($hub, $room, $student);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => $student->id]);
    $hub->close($s->conn);
    $retry = joined($hub, $room, $student);
    expect($retry->last('error')['text'])->toBe('Вы отключены от чата этим вебинаром.')->and($retry->of('roster'))->toBe([]);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'unban', 'target' => $student->id]);
    $after = joined($hub, $room, $student);
    expect($after->last('roster')['online'])->toBe(2);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => 'Хулиган']);
    expect(joined($hub, $room, null, 'Хулиган')->last('error')['text'])->toBe('Вы отключены от чата этим вебинаром.');
});

it('удаление сообщения: событие всем и текст скрыт в истории; чужое сообщение другой комнаты не трогается', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    [, , , $other] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);
    $s = joined($hub, $room, $student);
    say($hub, $s, ['type' => 'message', 'room' => $room, 'text' => 'удали меня']);
    $id = $t->last('chat')['id'];
    $foreign = (new WebinarMessage)->forceFill(['webinar_id' => $other->id, 'author_name' => 'Х', 'role' => 'STUDENT', 'text' => 'чужое']);
    $foreign->save();

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'delete', 'messageId' => $foreign->id]);
    expect(WebinarMessage::query()->find($foreign->id)->deleted_at)->toBeNull();

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'delete', 'messageId' => $id]);
    expect($t->last('mod'))->toBe(['type' => 'mod', 'room' => $room, 'action' => 'delete', 'messageId' => $id, 'by' => 'Ведущий'])
        ->and($s->last('mod')['messageId'])->toBe($id);
    $row = collect($this->getJson("/v1/webinars/{$webinar->id}/messages", bearer($teacher))->json())->firstWhere('id', $id);
    expect($row)->toMatchArray(['deleted' => true, 'text' => null]);
});

it('поднятая рука: в presence, повторный сигнал опускает; передача слова только ведущему', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);
    $s = joined($hub, $room, $student);

    say($hub, $s, ['type' => 'hand', 'room' => $room]);
    expect($t->last('hand'))->toBe(['type' => 'hand', 'room' => $room, 'from' => $student->id, 'userName' => 'Слушатель', 'raised' => true])
        ->and($t->last('presence')['hands'])->toBe([$student->id]);
    say($hub, $s, ['type' => 'hand', 'room' => $room]);
    expect($t->last('hand')['raised'])->toBeFalse()->and($t->last('presence')['hands'])->toBe([]);

    say($hub, $s, ['type' => 'hand', 'room' => $room]);
    say($hub, $s, ['type' => 'floor', 'room' => $room, 'target' => $student->id]);
    expect($s->last('error')['text'])->toBe('Передавать слово может только ведущий.');

    say($hub, $t, ['type' => 'floor', 'room' => $room, 'target' => $student->id]);
    expect($s->last('floor'))->toBe(['type' => 'floor', 'room' => $room, 'to' => $student->id, 'by' => 'Ведущий', 'granted' => true, 'speakers' => [$student->id]])
        ->and($s->last('presence')['hands'])->toBe([]);

    say($hub, $t, ['type' => 'floor', 'room' => $room, 'target' => $student->id, 'grant' => false]);
    expect($s->last('floor'))->toBe(['type' => 'floor', 'room' => $room, 'to' => $student->id, 'by' => 'Ведущий', 'granted' => false, 'speakers' => []]);
});

it('ушедший участник больше не «поднят рукой» и пропадает из presence', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);
    $s = joined($hub, $room, $student);
    say($hub, $s, ['type' => 'hand', 'room' => $room]);

    $hub->close($s->conn);
    $p = $t->last('presence');
    expect($p['count'])->toBe(1)->and($p['hands'])->toBe([]);
    say($hub, $s, ['type' => 'message', 'room' => $room, 'text' => 'после выхода']);
    expect($t->of('chat'))->toBe([]);
});

it('отличие от Node: ведущий — только админ, ведущий вебинара и владелец курса; чужой преподаватель не модератор', function () {
    [$teacher, $course, , $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $outsiderTeacher = User::factory()->teacher()->create();
    $admin = User::factory()->admin()->create();
    $courseOwner = User::factory()->teacher()->create();
    $course->forceFill(['teacher_id' => $courseOwner->id])->save();
    enrollUser($outsiderTeacher, $course); // без записи его не пустили бы в чат вовсе (отдельный тест); здесь важно, что модератором он не становится

    $t = joined($hub, $room, $teacher);
    $o = joined($hub, $room, $outsiderTeacher);
    say($hub, $o, ['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => 'x']);
    say($hub, $o, ['type' => 'floor', 'room' => $room, 'target' => 'x']);
    expect($o->of('error'))->toHaveCount(2)->and($t->of('mod'))->toBe([]);

    foreach ([$admin, $courseOwner] as $moderator) {
        $m = joined($hub, $room, $moderator);
        say($hub, $m, ['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => 'y']);
        expect($m->of('error'))->toBe([])->and($m->last('mod')['action'])->toBe('mute');
    }
});

it('отличие от Node: комната должна принадлежать вебинару; чужие названия не создают состояния', function () {
    $hub = newHub();
    foreach (['skillup-неизвестная', 'x', str_repeat('я', 400)] as $room) {
        $c = chatClient($hub);
        say($hub, $c, ['type' => 'join', 'room' => $room, 'name' => 'Гость']);
        expect($c->last('error')['text'])->toBe('Комната не найдена.')->and($c->of('roster'))->toBe([]);
    }
    $c = chatClient($hub);
    say($hub, $c, ['type' => 'message', 'room' => 'skillup-zzz', 'text' => 'привет']);
    expect($c->messages)->toBe([]);
});

it('лимит 500 мест действует для участников, ведущий проходит всегда', function () {
    [$teacher, $course, $student, $webinar] = webinarSetup();
    $filler = User::factory()->create();
    enrollUser($filler, $course);
    $token = (string) substr(bearer($filler)['Authorization'], 7);
    $hub = newHub();
    $room = $webinar->room_name;
    for ($i = 0; $i < WebinarHub::MAX_ROOM; $i++) {
        // Присутствие каждому шлётся целиком: полные клиенты на 500 человек съели бы память теста.
        // Места заполняют вошедшие (подключения одного пользователя считаются отдельно): гостей в комнате не больше 100.
        $c = $hub->connect(fn () => null);
        $hub->onMessage($c, json_encode(['type' => 'join', 'room' => $room, 'token' => $token]));
    }

    $late = joined($hub, $room, $student);
    expect($late->last('error')['text'])->toBe('Комната заполнена (лимит 500 участников).')->and($late->of('roster'))->toBe([]);
    $t = joined($hub, $room, $teacher);
    expect($t->last('roster')['online'])->toBe(501);
});

it('безопасность (находка агента-тестировщика): не записанный на курс не входит в чат чужого вебинара, записанный и ведущий входят; гость по-прежнему читает', function () {
    [$teacher, $course, $student, $webinar] = webinarSetup();
    $outsider = User::factory()->create(); // зарегистрирован, но на курс не записан
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);

    $o = joined($hub, $room, $outsider);
    expect($o->last('error')['text'])->toBe('Нет доступа к вебинару: запишитесь на курс.')->and($o->of('roster'))->toBe([]);
    say($hub, $o, ['type' => 'message', 'room' => $room, 'text' => 'я без записи']);
    expect($t->of('chat'))->toBe([])->and($t->last('presence')['count'])->toBe(1); // в комнате его нет и писать он не может

    $s = joined($hub, $room, $student);
    expect($s->last('roster'))->not->toBeNull()->and($s->of('error'))->toBe([]);
    $g = joined($hub, $room, null, 'Гость');
    expect($g->last('roster'))->not->toBeNull();

    enrollUser($outsider, $course); // после записи пускают
    expect(joined($hub, $room, $outsider)->last('roster'))->not->toBeNull();
});

it('безопасность (находка агента-тестировщика): ведущего и администратора нельзя приглушить или отключить, модератор получает объяснение', function () {
    [$teacher, $course, $student, $webinar] = webinarSetup();
    $admin = User::factory()->admin()->create();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);
    $a = joined($hub, $room, $admin);
    $s = joined($hub, $room, $student);

    foreach (['mute', 'ban'] as $action) {
        foreach ([$teacher, $admin] as $target) {
            say($hub, $a, ['type' => 'mod', 'room' => $room, 'action' => $action, 'target' => $target->id]);
            expect($a->last('error')['text'])->toBe('Ведущего и администратора нельзя приглушить или отключить.');
        }
    }
    say($hub, $t, ['type' => 'message', 'room' => $room, 'text' => 'ведущий всё ещё говорит']);
    expect($s->last('chat')['text'])->toBe('ведущий всё ещё говорит')->and($t->of('error'))->toBe([]);

    say($hub, $a, ['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $student->id]); // студента — можно
    expect($s->last('mod')['action'])->toBe('mute');
});

it('мусорные кадры игнорируются: не JSON, не объект, без комнаты, слишком длинные, неизвестный тип', function () {
    [$teacher, , , $webinar] = webinarSetup();
    $hub = newHub();
    $t = joined($hub, $webinar->room_name, $teacher);
    $count = count($t->messages);

    foreach (['', 'не json', '[]', '"строка"', '123', '{"type":"join"}', '{"type":"join","room":5}', '{"type":"wat","room":"'.$webinar->room_name.'"}', json_encode(['type' => 'message', 'room' => $webinar->room_name, 'text' => str_repeat('я', 20000)])] as $raw) {
        $hub->onMessage($t->conn, $raw);
    }
    $hub->onMessage($t->conn, str_repeat('[', 5000));

    expect(count($t->messages))->toBe($count);
});

it('повторный join в другую комнату выводит из прежней', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    [, $otherCourse, , $other] = webinarSetup();
    enrollUser($student, $otherCourse);
    $hub = newHub();
    $t = joined($hub, $webinar->room_name, $teacher);
    $s = joined($hub, $webinar->room_name, $student);

    say($hub, $s, ['type' => 'join', 'room' => $other->room_name, 'token' => (string) substr(bearer($student)['Authorization'], 7)]);

    expect($t->last('presence')['count'])->toBe(1)->and($s->last('roster')['online'])->toBe(1);
});

it('ревью: гость не может назваться идентификатором пользователя — имя заменяется на «Гость»', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);

    joined($hub, $room, null, strtoupper($student->id));

    $names = collect($t->last('presence')['users'])->pluck('name')->all();
    expect($names)->toContain('Гость')->and($names)->not->toContain(strtoupper($student->id));
});

it('ревью: повторные входы не сбрасывают лимит сообщений — он считается и на участника, и на подключение', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub(fn () => 1000.0);
    $room = $webinar->room_name;
    $t = joined($hub, $room, $teacher);
    $s = joined($hub, $room, $student);
    $token = (string) substr(bearer($student)['Authorization'], 7);

    // Студент шлёт 12 сообщений, каждые три — повторный вход (всего 3 переподключения: лимит входов 5 за 10 с не превышен).
    for ($i = 0; $i < 12; $i++) {
        if ($i > 0 && $i % 3 === 0) {
            say($hub, $s, ['type' => 'join', 'room' => $room, 'token' => $token]);
        }
        say($hub, $s, ['type' => 'message', 'room' => $room, 'text' => "спам-$i"]);
    }

    expect($t->of('chat', fn ($m) => strncmp($m['text'], 'спам-', strlen('спам-')) === 0))->toHaveCount(6);
});

it('ревью: флуд кадрами закрывает подключение, частые join отклоняются', function () {
    [$teacher, , , $webinar] = webinarSetup();
    $hub = newHub(fn () => 1000.0);
    $room = $webinar->room_name;
    $closed = false;
    $conn = $hub->connect(fn () => null, function () use (&$closed) { $closed = true; });

    for ($i = 0; $i < 70; $i++) {
        $hub->onMessage($conn, json_encode(['type' => 'typing', 'room' => $room]));
    }
    expect($closed)->toBeTrue();

    $c = chatClient($hub);
    for ($i = 0; $i < 7; $i++) {
        say($hub, $c, ['type' => 'join', 'room' => $room, 'name' => "Г$i"]);
    }
    expect($c->of('roster'))->toHaveCount(5)->and($c->last('error')['text'])->toBe('Слишком часто. Подождите немного.');
});

it('ревью: бан выбрасывает уже подключённого из комнаты; ведущего и администратора банить нельзя', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $hub = newHub();
    $room = $webinar->room_name;
    $admin = User::factory()->admin()->create();
    $t = joined($hub, $room, $teacher);
    $a = joined($hub, $room, $admin);
    $s = joined($hub, $room, $student);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => $admin->id]);
    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => $teacher->id]);
    expect($t->of('mod'))->toBe([])->and($t->last('presence')['count'])->toBe(3);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => $student->id]);
    expect($s->last('mod')['action'])->toBe('ban')->and($t->last('presence')['count'])->toBe(2);
    say($hub, $s, ['type' => 'message', 'room' => $room, 'text' => 'я ещё здесь?']);
    expect($t->of('chat'))->toBe([]);
});

it('ревью: подключения, не вошедшие в комнату, закрываются по таймеру', function () {
    [$teacher, , , $webinar] = webinarSetup();
    $now = 1000.0;
    $hub = newHub(function () use (&$now) { return $now; });
    $closed = [];
    $silent = $hub->connect(fn () => null, function () use (&$closed) { $closed[] = 'silent'; });
    $active = $hub->connect(fn () => null, function () use (&$closed) { $closed[] = 'active'; });
    $hub->onMessage($active, json_encode(['type' => 'join', 'room' => $webinar->room_name, 'name' => 'Живой']));

    $now += 31;
    $hub->dropIdle(30.0);

    expect($closed)->toBe(['silent']);
});

it('присутствие склеивается: серия входов даёт одну рассылку с полным списком, задержка растёт с размером комнаты', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $queue = [];
    $hub = newHub();
    $hub->useScheduler(function (float $seconds, Closure $action) use (&$queue) {
        $queue[] = [$seconds, $action];
    });
    $room = $webinar->room_name;

    $t = joined($hub, $room, $teacher);
    $s1 = joined($hub, $room, $student);
    $s2 = joined($hub, $room, $student);
    $s3 = joined($hub, $room, null, 'Гость');

    expect($queue)->toHaveCount(1)->and($queue[0][0])->toBe(0.25) // одна запланированная рассылка на все входы
        ->and($t->of('presence'))->toBe([]); // пока не сработал таймер, присутствия нет (roster при входе приходит сразу)
    expect($t->last('roster'))->not->toBeNull();

    ($queue[0][1])();

    $p = $t->last('presence');
    expect($p['count'])->toBe(4)->and($t->of('presence'))->toHaveCount(1)->and($s3->of('presence'))->toHaveCount(1)
        ->and($s3->last('presence')['users'])->toBe($p['users']); // всем одинаковый кадр

    // После срабатывания следующее изменение снова планирует рассылку.
    $hub->close($s1->conn);
    expect($queue)->toHaveCount(2);
    ($queue[1][1])();
    expect($t->last('presence')['count'])->toBe(3);
});

it('задержка присутствия растёт с размером комнаты: 0,25 с в малой, 2 мс на участника в большой', function () {
    [, , $student, $webinar] = webinarSetup();
    $queue = [];
    $hub = newHub();
    $hub->useScheduler(function (float $seconds, Closure $action) use (&$queue) {
        $queue[] = [$seconds, $action];
    });
    $token = (string) substr(bearer($student)['Authorization'], 7);
    $join = function () use ($hub, $webinar, $token) {
        $c = $hub->connect(fn () => null);
        $hub->onMessage($c, json_encode(['type' => 'join', 'room' => $webinar->room_name, 'token' => $token]));
    };

    for ($i = 0; $i < 300; $i++) {
        $join();
    }
    expect($queue)->toHaveCount(1)->and($queue[0][0])->toBe(0.25); // вся серия входов — одна рассылка

    ($queue[0][1])();
    $join(); // 301-й участник: рассылка планируется заново, задержка по размеру комнаты
    expect($queue)->toHaveCount(2)->and($queue[1][0])->toBe(301 * 0.002);
});

it('в большой комнате присутствие перечисляет поимённо не больше 100: ведущий в списке, count точный, truncated', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $queue = [];
    $hub = newHub();
    $hub->useScheduler(function (float $seconds, Closure $action) use (&$queue) {
        $queue[] = [$seconds, $action];
    });
    $room = $webinar->room_name;
    $token = (string) substr(bearer($student)['Authorization'], 7);
    for ($i = 0; $i < 149; $i++) {
        $c = $hub->connect(fn () => null);
        $hub->onMessage($c, json_encode(['type' => 'join', 'room' => $room, 'token' => $token]));
    }
    $t = joined($hub, $room, $teacher); // ведущий входит последним, но в список попадает первым
    ($queue[0][1])();

    $p = $t->last('presence');
    expect($p['count'])->toBe(150)->and($p['users'])->toHaveCount(100)->and($p['truncated'])->toBeTrue()
        ->and($p['users'][0]['role'])->toBe('TEACHER');
});

it('баны и мьюты переживают перезапуск процесса: хранятся в базе и подхватываются при первом входе в комнату', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    $room = $webinar->room_name;
    $hub = newHub();
    $t = joined($hub, $room, $teacher);
    $s = joined($hub, $room, $student);

    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $student->id]);
    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $student->id]); // повтор не плодит строки
    say($hub, $t, ['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => 'Хулиган']);
    expect(DB::table('webinar_chat_flags')->where('webinar_id', $webinar->id)->count())->toBe(2);

    // «Перезапуск»: новый хаб без памяти.
    $fresh = newHub();
    $t2 = joined($fresh, $room, $teacher);
    $s2 = joined($fresh, $room, $student);
    say($fresh, $s2, ['type' => 'message', 'room' => $room, 'text' => 'я приглушён?']);
    expect($s2->last('error')['text'])->toBe('Вы приглушены ведущим.')
        ->and(joined($fresh, $room, null, 'Хулиган')->last('error')['text'])->toBe('Вы отключены от чата этим вебинаром.')
        ->and($t2->last('roster')['muted'])->toBe([$student->id]);

    // Снятие записывается: после ещё одного «перезапуска» мьюта уже нет.
    say($fresh, $t2, ['type' => 'mod', 'room' => $room, 'action' => 'unmute', 'target' => $student->id]);
    say($fresh, $t2, ['type' => 'mod', 'room' => $room, 'action' => 'unban', 'target' => 'Хулиган']);
    expect(DB::table('webinar_chat_flags')->where('webinar_id', $webinar->id)->count())->toBe(0);
    $third = newHub();
    joined($third, $room, $teacher);
    $s3 = joined($third, $room, $student);
    say($third, $s3, ['type' => 'message', 'room' => $room, 'text' => 'теперь можно']);
    expect($s3->of('error'))->toBe([]);
});

it('флаги чата привязаны к своему вебинару и удаляются вместе с ним', function () {
    [$teacher, , $student, $webinar] = webinarSetup();
    [, $otherCourse, , $other] = webinarSetup();
    enrollUser($student, $otherCourse);
    $hub = newHub();
    $t = joined($hub, $webinar->room_name, $teacher);
    say($hub, $t, ['type' => 'mod', 'room' => $webinar->room_name, 'action' => 'ban', 'target' => $student->id]);

    $fresh = newHub();
    expect(joined($fresh, $other->room_name, $student)->last('roster'))->not->toBeNull(); // в другой комнате бана нет

    $webinar->delete();
    expect(DB::table('webinar_chat_flags')->count())->toBe(0);
});

it('webrtc сигналинг: вход с kind=rtc пускает участников с российским STUN и отвергает гостей; права слова и ретрансляция offer/answer/ice', function () {
    [$teacher, $course, $student, $webinar] = webinarSetup();
    $second = User::factory()->create(['full_name' => 'Второй']);
    enrollUser($second, $course);
    $hub = new WebinarHub(app(JwtTokens::class), null, [
        'stun_urls' => ['stun:stun.sipnet.ru:3478', 'stun:stun.zadarma.com:3478'],
    ]);
    $room = $webinar->room_name;

    // Гостю видеокомната недоступна.
    $guest = rtcJoined($hub, $room, null, 'Гость');
    expect($guest->last('error')['text'])->toBe('Для участия в видеовебинаре войдите в аккаунт.')
        ->and($guest->of('rtc-welcome'))->toBe([]);

    $t = rtcJoined($hub, $room, $teacher);
    $s1 = rtcJoined($hub, $room, $student);
    $s2 = rtcJoined($hub, $room, $second);

    $tw = $t->last('rtc-welcome');
    $s1w = $s1->last('rtc-welcome');
    expect($tw['canPublish'])->toBeTrue()
        ->and($tw['iceServers'][0]['urls'])->toBe(['stun:stun.sipnet.ru:3478', 'stun:stun.zadarma.com:3478'])
        ->and($s1w['canPublish'])->toBeFalse()
        ->and($s1w['peers'])->toHaveCount(1);

    // Обычный слушатель не может слать rtc-offer другому слушателю без права слова.
    $s2Id = $s2->last('rtc-welcome')['selfId'];
    $s1Id = $s1w['selfId'];
    $tId = $tw['selfId'];
    say($hub, $s1, ['type' => 'rtc-offer', 'room' => $room, 'to' => $s2Id, 'sdp' => ['type' => 'offer', 'sdp' => 'v=0']]);
    expect($s2->of('rtc-offer'))->toBe([]);

    // Ведущий может слать rtc-offer и менять состояние медиа; статус рассылается rtc-пирам.
    say($hub, $t, ['type' => 'rtc-media', 'room' => $room, 'cam' => true, 'mic' => true, 'screen' => false, 'camStreamId' => 'cam-1']);
    expect($s1->last('rtc-media')['media'])->toMatchArray(['cam' => true, 'mic' => true, 'screen' => false, 'camStreamId' => 'cam-1']);

    say($hub, $t, ['type' => 'rtc-offer', 'room' => $room, 'to' => $s1Id, 'sdp' => ['type' => 'offer', 'sdp' => 'v=0']]);
    expect($s1->last('rtc-offer'))->toMatchArray(['from' => $tId, 'fromCanPublish' => true, 'sdp' => ['type' => 'offer', 'sdp' => 'v=0']]);

    say($hub, $s1, ['type' => 'rtc-answer', 'room' => $room, 'to' => $tId, 'sdp' => ['type' => 'answer', 'sdp' => 'v=0']]);
    expect($t->last('rtc-answer'))->toMatchArray(['from' => $s1Id, 'sdp' => ['type' => 'answer', 'sdp' => 'v=0']]);

    say($hub, $t, ['type' => 'rtc-ice', 'room' => $room, 'to' => $s1Id, 'candidate' => ['candidate' => 'candidate:1 1 UDP 1 127.0.0.1 9 typ host', 'sdpMid' => '0', 'sdpMLineIndex' => 0]]);
    expect($s1->last('rtc-ice')['candidate']['sdpMid'])->toBe('0');

    // После передачи слова слушатель может отправлять offer другому слушателю; отзыв слова запрещает.
    say($hub, $t, ['type' => 'floor', 'room' => $room, 'target' => $student->id, 'grant' => true]);
    expect($s1->conn->canPublish)->toBeTrue();
    say($hub, $s1, ['type' => 'rtc-offer', 'room' => $room, 'to' => $s2Id, 'sdp' => ['type' => 'offer', 'sdp' => 'v=0']]);
    expect($s2->last('rtc-offer')['from'])->toBe($s1Id);

    say($hub, $t, ['type' => 'floor', 'room' => $room, 'target' => $student->id, 'grant' => false]);
    expect($s1->conn->canPublish)->toBeFalse();
});
