<?php

namespace App\Services\Chat;

use App\Models\ApiDate;
use App\Models\User;
use App\Models\WebinarMessage;
use App\Support\Js;
use App\Support\JwtTokens;
use App\Support\Role;
use App\Support\Text;
use Carbon\Carbon;
use Closure;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Хаб чата вебинаров (перенос backend/src/services/webinarHub.ts). Протокол /ws тот же:
 * входящие join / message / typing / hand / floor / mod, исходящие presence / roster / chat / typing / hand / floor / mod / error.
 *
 * Отличия от Node (в docs/PHP_DESIGN.md):
 *  - комната должна быть комнатой существующего вебинара (в Node подходило любое имя, и память росла от случайных комнат);
 *  - ведущим считается администратор, ведущий вебинара и владелец курса (в Node — любой преподаватель в любой комнате);
 *  - промежуточный токен 2FA не годится для входа;
 *  - гости без токена только читают: писать, поднимать руку и сигналить о наборе текста могут вошедшие (решение владельца:
 *    иначе мьют и бан гостя обходились сменой имени);
 *  - лимит сообщений считается на участника, а не на сокет: переподключение его не сбрасывает.
 * Состояние (комнаты, мьюты, баны, руки) хранится в памяти одного процесса; для нескольких процессов нужен Redis (этап 4).
 */
final class WebinarHub
{
    /**
     * @readonly
     */
    private JwtTokens $tokens;
    /**
     * @readonly
     */
    private ?Closure $clock = null;
    public const MAX_ROOM = 500;

    public const MAX_TEXT = 2000;

    public const RATE_LIMIT = 6;

    public const RATE_WINDOW_SEC = 10;

    public const MAX_NAME = 80;

    private const MAX_FRAME = 16384;

    private const MAX_RTC_FRAME = 65536;

    /** Кадров любого типа с одного подключения за окно; больше — подключение закрывается (флуд join/hand/typing). */
    private const MAX_FRAMES = 60;

    /** Кадров WebRTC-сигналинга с аутентифицированного RTC-подключения за окно (ICE + renegotiation). */
    private const MAX_RTC_FRAMES = 600;

    private const MAX_JOINS = 5;

    /** Гостей в комнате не больше: иначе скрипт из сотен гостевых сокетов занял бы места вошедшим студентам. */
    private const MAX_GUESTS = 100;

    private const MAX_FLAGGED_PER_ROOM = 1000;

    /** Сколько участников присутствие перечисляет поимённо: в комнате на 500 человек полный список (45 КБ) каждому был бы лавиной. */
    private const PRESENCE_LIST_MAX = 100;

    private const WEBINAR_CACHE_TTL = 300;

    private const MISSING_CACHE_MAX = 1000;

    /** @var array<string, array<string, ChatConnection>> */
    private array $rooms = [];

    /** @var array<string, array<string, true>> */
    private array $muted = [];

    /** @var array<string, array<string, true>> */
    private array $banned = [];

    /** @var array<string, array<string, true>> */
    private array $hands = [];

    /** @var array<string, array<string, true>> участники, которым ведущий предоставил слово (право публикации в WebRTC) */
    private array $speakers = [];

    /** @var array<string, mixed> */
    private array $webrtc = [];

    /** @var array<string, array<string, list<float>>> */
    private array $stamps = [];

    /** @var array<string, int> Счётчик обращений по комнатам для периодической чистки $stamps */
    private array $stampsCleanup = [];

    /** @var array<string, array{id: string, teacher_id: ?string, owner_id: ?string, at: int}> */
    private array $webinars = [];

    /** @var array<string, int> */
    private array $missing = [];

    /** @var array<string, ChatConnection> */
    private array $connections = [];

    private int $seq = 0;

    /** @param ?Closure(): float $clock секунды с долями; подменяется в тестах */
    /** @var ?Closure(float, Closure): void отложенный запуск (секунды, действие); без него присутствие рассылается сразу (тесты) */
    private ?Closure $scheduler = null;

    /** @var array<string, true> */
    private array $presencePending = [];

    /** @var array<string, true> комнаты, для которых баны и мьюты уже прочитаны из базы */
    private array $flagsLoaded = [];

    public function __construct(JwtTokens $tokens, ?Closure $clock = null, array $webrtc = [])
    {
        $this->tokens = $tokens;
        $this->clock = $clock;
        $this->webrtc = $webrtc;
    }

    /**
     * Присутствие (полный список участников всем) при входе сотен людей дорого: n входов дают n² кадров. С планировщиком
     * частые изменения склеиваются: одна рассылка не чаще раза в 0,25 с (в большой комнате реже: 2 мс на участника, до 2 с).
     *
     * @param  Closure(float, Closure): void  $after
     */
    public function useScheduler(Closure $after): void
    {
        $this->scheduler = $after;
    }

    /** @param Closure(string): void $sink */
    public function connect(Closure $sink, ?Closure $closer = null): ChatConnection
    {
        $conn = new ChatConnection('s'.(++$this->seq), $sink, $closer);
        $conn->openedAt = $this->now();
        $this->connections[$conn->id] = $conn;

        return $conn;
    }

    /** Закрывает подключения, которые дольше $seconds не вошли ни в одну комнату. */
    public function dropIdle(float $seconds): void
    {
        $now = $this->now();
        foreach ($this->connections as $conn) {
            if ($conn->room === null && $now - $conn->openedAt > $seconds) {
                $conn->disconnect();
                $this->close($conn);
            }
        }
    }

    public function close(ChatConnection $conn): void
    {
        unset($this->connections[$conn->id]);
        $conn->closed = true;
        $this->leaveRoom($conn);
    }

    public function onMessage(ChatConnection $conn, string $raw): void
    {
        $len = strlen($raw);
        $maxLen = ($conn->room !== null && $conn->userId !== null && $conn->kind === 'rtc')
            ? self::MAX_RTC_FRAME
            : self::MAX_FRAME;
        if ($conn->closed || $len > $maxLen) {
            return;
        }
        $msg = json_decode($raw, true, 16);
        $isJoinedRtc = is_array($msg)
            && ! Js::isList($msg)
            && $conn->room !== null
            && $conn->userId !== null
            && $conn->kind === 'rtc'
            && is_string($msg['type'] ?? null)
            && strncmp($msg['type'], 'rtc-', 4) === 0;

        if ($isJoinedRtc ? $this->tooManyRtcFrames($conn) : $this->tooManyFrames($conn)) {
            $conn->disconnect();
            $this->close($conn);

            return;
        }
        if (! is_array($msg) || Js::isList($msg)) {
            return;
        }
        if (! $isJoinedRtc && $len > self::MAX_FRAME) {
            return;
        }
        $room = isset($msg['room']) && is_string($msg['room']) ? Text::sliceUtf16($msg['room'], 255) : '';
        if ($room === '') {
            return;
        }

        try {
            $this->dispatch($conn, $msg, $room);
        } catch (Throwable $e) {
            // Ошибка БД или кода не должна ронять процесс: клиент получит общий отказ, подробности только в лог.
            report($e);
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Временная ошибка сервера.']);
        }
    }

    /** Скользящее окно кадров на подключение: каждый кадр, даже мусорный, стоит процессу работы. */
    private function tooManyFrames(ChatConnection $conn): bool
    {
        $now = $this->now();
        $conn->frames = array_values(array_filter($conn->frames, fn (float $t) => $now - $t < self::RATE_WINDOW_SEC));
        $conn->frames[] = $now;

        return count($conn->frames) > self::MAX_FRAMES;
    }

    private function tooManyRtcFrames(ChatConnection $conn): bool
    {
        $now = $this->now();
        $conn->rtcFrames = array_values(array_filter($conn->rtcFrames, fn (float $t) => $now - $t < self::RATE_WINDOW_SEC));
        $conn->rtcFrames[] = $now;

        return count($conn->rtcFrames) > self::MAX_RTC_FRAMES;
    }

    private function dispatch(ChatConnection $conn, array $msg, string $room): void
    {
        switch ($msg['type'] ?? null) {
            case 'join':
                $this->join($conn, $msg, $room);
                break;
            case 'message':
                $this->chat($conn, $msg, $room);
                break;
            case 'hand':
                $this->hand($conn, $room, array_key_exists('raised', $msg) ? (bool) $msg['raised'] : null);
                break;
            case 'floor':
                $this->floor($conn, $msg, $room);
                break;
            case 'mod':
                $this->mod($conn, $msg, $room);
                break;
            case 'typing':
                $conn->room === $room && $conn->userId !== null ? $this->deliver($room, ['type' => 'typing', 'room' => $room, 'from' => $conn->name], $conn->id) : null;
                break;
            case 'rtc-offer':
            case 'rtc-answer':
            case 'rtc-ice':
            case 'rtc-request':
                $this->relayRtc($conn, $msg, $room);
                break;
            case 'rtc-media':
                $this->updateRtcMedia($conn, $msg, $room);
                break;
            case 'ping':
                if ($conn->room === $room) {
                    $conn->send(['type' => 'pong', 'room' => $room]);
                }
                break;
            default:
                null;
                break;
        }
    }

    // ------------------------------------------------------------------ вход и выход

    private function join(ChatConnection $conn, array $msg, string $room): void
    {
        $now = $this->now();
        $conn->joins = array_values(array_filter($conn->joins, fn (float $t) => $now - $t < self::RATE_WINDOW_SEC));
        if (count($conn->joins) >= self::MAX_JOINS) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Слишком часто. Подождите немного.']);

            return;
        }
        $conn->joins[] = $now;

        $webinar = $this->webinar($room);
        if ($webinar === null) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Комната не найдена.']);

            return;
        }
        $who = $this->identify($msg);
        if ($who === null) {
            // Токен передан, но не принят (истёк, подделан, промежуточный токен 2FA): вошедший не должен молча стать гостем.
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Сессия истекла или токен недействителен: войдите в аккаунт заново.']);

            return;
        }
        $key = $who['userId'] ?? $who['name'];
        $this->loadFlags($room, $webinar['id']);

        if (isset($this->banned[$room][$key])) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Вы отключены от чата этим вебинаром.']);

            return;
        }

        $kind = (isset($msg['kind']) && $msg['kind'] === 'rtc') ? 'rtc' : 'chat';
        if ($kind === 'rtc' && $who['userId'] === null) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Для участия в видеовебинаре войдите в аккаунт.']);

            return;
        }

        // Как в HTTP (WebinarController::load): войти в чат вебинара может ведущий, владелец курса, администратор или записанный на курс.
        // Гость без аккаунта по-прежнему только читает (решение владельца), проверки записи ему не нужны.
        $staff = $who['userId'] !== null && ($who['role'] === Role::ADMIN || $webinar['teacher_id'] === $who['userId'] || $webinar['owner_id'] === $who['userId']);
        if ($who['userId'] !== null && ! $staff && ! $this->enrolled($who['userId'], $webinar['course_id'])) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Нет доступа к вебинару: запишитесь на курс.']);

            return;
        }

        $moderator = $who['userId'] !== null && ($who['role'] === Role::ADMIN || $webinar['teacher_id'] === $who['userId'] || $webinar['owner_id'] === $who['userId']);

        // Лимит мест действует только для участников: ведущий проходит всегда.
        if ($kind === 'chat' && $who['userId'] === null && count(array_filter($this->rooms[$room] ?? [], fn (ChatConnection $c) => $c->kind === 'chat' && $c->userId === null)) >= self::MAX_GUESTS) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Гостевые места заняты: войдите в аккаунт.']);

            return;
        }
        $sameKindCount = count(array_filter($this->rooms[$room] ?? [], fn (ChatConnection $c) => $c->kind === $kind));
        if (! $moderator && $sameKindCount >= self::MAX_ROOM) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Комната заполнена (лимит '.self::MAX_ROOM.' участников).']);

            return;
        }

        $this->leaveRoom($conn);
        $conn->room = $room;
        $conn->kind = $kind;
        $conn->name = $who['name'];
        $conn->role = $who['role'];
        $conn->userId = $who['userId'];
        $conn->moderator = $moderator;
        $conn->canPublish = $moderator || isset($this->speakers[$room][$key]);
        $conn->media = ['cam' => false, 'mic' => false, 'screen' => false];

        $this->rooms[$room][$conn->id] = $conn;
        if ($kind === 'rtc') {
            $conn->send([
                'type' => 'rtc-welcome',
                'room' => $room,
                'selfId' => $conn->id,
                'userId' => $conn->userId,
                'name' => $conn->name,
                'role' => $conn->role,
                'moderator' => $conn->moderator,
                'canPublish' => $conn->canPublish,
                'iceServers' => $this->rtcIceServers(),
                'hands' => array_map('strval', array_keys($this->hands[$room] ?? [])),
                'speakers' => array_map('strval', array_keys($this->speakers[$room] ?? [])),
                'peers' => $this->rtcPeers($room, $conn->id),
            ]);
            $this->deliverRtc($room, [
                'type' => 'rtc-peer-joined',
                'room' => $room,
                'peer' => $this->rtcPeerInfo($conn),
            ], $conn->id);
        } else {
            $this->presence($room);
            $conn->send(['type' => 'roster', 'room' => $room] + $this->roster($room));
        }
    }

    private function leaveRoom(ChatConnection $conn): void
    {
        $room = $conn->room;
        if ($room === null) {
            return;
        }
        $wasKind = $conn->kind;
        $who = $this->identity($conn);
        $wasUserId = $conn->userId;
        unset($this->rooms[$room][$conn->id]);
        $stillPresent = false;
        foreach ($this->rooms[$room] ?? [] as $other) {
            if ($this->identity($other) === $who) {
                $stillPresent = true;
                break;
            }
        }
        $hadHand = isset($this->hands[$room][$who]);
        if (! $stillPresent) {
            unset($this->hands[$room][$who]);
        }
        if (empty($this->rooms[$room])) {
            unset($this->rooms[$room], $this->speakers[$room], $this->hands[$room], $this->stamps[$room], $this->stampsCleanup[$room]);
        }
        $conn->room = null;
        $conn->kind = 'chat';
        $conn->moderator = false;
        $conn->canPublish = false;
        $conn->media = ['cam' => false, 'mic' => false, 'screen' => false];
        if ($wasKind === 'rtc') {
            $this->deliverRtc($room, [
                'type' => 'rtc-peer-left',
                'room' => $room,
                'peerId' => $conn->id,
                'userId' => $wasUserId,
            ]);
            if ($hadHand && ! $stillPresent) {
                $this->presence($room);
            }
        } else {
            $this->presence($room);
        }
    }

    /** Имя и роль берутся из БД по токену (роль нельзя подделать), иначе участник — гость с именем из сообщения. */
    /** @return ?array{userId: ?string, name: string, role: string} null — токен передан, но недействителен */
    private function identify(array $msg): ?array
    {
        $token = $msg['token'] ?? null;
        if ($token !== null && $token !== '') {
            // Любое непустое значение, кроме действительной строки-токена (число, список), — недействительный токен.
            $claims = is_string($token) ? $this->tokens->decode($token) : null;
            if ($claims !== null && is_string($claims->id ?? null) && empty($claims->pending2fa)) {
                $user = $this->db(fn () => User::query()->select(['id', 'full_name', 'role'])->find($claims->id));
                if ($user !== null) {
                    return ['userId' => $user->id, 'name' => $user->full_name, 'role' => $user->role];
                }
            }

            return null;
        }
        $name = isset($msg['name']) && is_scalar($msg['name']) ? Text::trim((string) $msg['name']) : '';
        $name = Text::trim(Text::sliceUtf16($name, self::MAX_NAME));

        // Ключ пользователя в модерации — его id: гость с именем-идентификатором делил бы с ним лимит, руку, мьют и бан.
        if ($name === '' || preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $name)) {
            $name = 'Гость';
        }

        return ['userId' => null, 'name' => $name, 'role' => Role::STUDENT];
    }

    /** Вебинар комнаты: id, ведущий и владелец курса. Для чужих названий комнат ответ null (с коротким кэшем отказов). */
    /** Записан ли пользователь на курс вебинара (запрос к базе при каждом входе: входы и так ограничены по частоте). */
    private function enrolled(string $userId, ?string $courseId): bool
    {
        if ($courseId === null) {
            return false;
        }

        return (bool) $this->db(fn () => DB::table('enrollments')->where('user_id', $userId)->where('course_id', $courseId)->exists());
    }

    private function webinar(string $room): ?array
    {
        $now = time();
        $hit = $this->webinars[$room] ?? null;
        if ($hit !== null && $now - $hit['at'] < self::WEBINAR_CACHE_TTL) {
            return $hit;
        }
        if (isset($this->missing[$room]) && $now - $this->missing[$room] < 30) {
            return null;
        }
        $row = $this->db(fn () => DB::table('webinars')
            ->leftJoin('courses', 'courses.id', '=', 'webinars.course_id')
            ->where('webinars.room_name', $room)
            ->first(['webinars.id', 'webinars.course_id', 'webinars.teacher_id', 'courses.teacher_id as owner_id']));
        if ($row === null) {
            unset($this->webinars[$room]);
            if (count($this->missing) >= self::MISSING_CACHE_MAX) {
                $this->missing = array_slice($this->missing, -(self::MISSING_CACHE_MAX / 2), null, true);
            }
            $this->missing[$room] = $now;

            return null;
        }

        return $this->webinars[$room] = ['id' => $row->id, 'course_id' => $row->course_id, 'teacher_id' => $row->teacher_id, 'owner_id' => $row->owner_id, 'at' => $now];
    }

    // ------------------------------------------------------------------ чат

    private function chat(ChatConnection $conn, array $msg, string $room): void
    {
        if ($conn->room === null || $conn->room !== $room) {
            return;
        }
        if ($conn->userId === null) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Гости только читают чат: войдите в аккаунт, чтобы писать.']);

            return;
        }
        $id = $this->identity($conn);
        if (isset($this->banned[$room][$id])) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Вы отключены от чата.']);

            return;
        }
        if (isset($this->muted[$room][$id])) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Вы приглушены ведущим.']);

            return;
        }
        if ($this->rateLimited($room, $id) || $this->connectionRateLimited($conn)) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Слишком часто. Подождите немного.']);

            return;
        }

        $text = isset($msg['text']) && is_scalar($msg['text']) && $msg['text'] !== false ? (string) $msg['text'] : '';
        $text = Text::trim(Text::sliceUtf16(Text::trim($text), self::MAX_TEXT));
        if ($text === '' || ! mb_check_encoding($text, 'UTF-8')) {
            return;
        }

        // Сообщения сохраняются: это история чата и основа для модерации. Ошибка записи чат не роняет.
        $savedId = null;
        $webinar = $this->webinar($room);
        if ($webinar !== null) {
            try {
                $row = new WebinarMessage;
                $row->forceFill([
                    'webinar_id' => $webinar['id'],
                    'user_id' => $conn->userId,
                    'author_name' => $conn->name ?? 'Гость',
                    'role' => $conn->role ?? Role::STUDENT,
                    'text' => $text,
                ]);
                $this->db(fn () => $row->save());
                $savedId = $row->id;
            } catch (Throwable $e) {
                report($e);
            }
        }

        $this->deliver($room, [
            'type' => 'chat',
            'room' => $room,
            'id' => $savedId,
            'from' => $conn->name ?? 'Гость',
            'role' => $conn->role ?? Role::STUDENT,
            'text' => $text,
            'at' => ApiDate::format(Carbon::now('UTC')),
        ]);
    }

    /** Сообщения подключения за окно: смена гостем имени между сообщениями лимит не сбрасывает. */
    private function connectionRateLimited(ChatConnection $conn): bool
    {
        $now = $this->now();
        $conn->messages = array_values(array_filter($conn->messages, fn (float $t) => $now - $t < self::RATE_WINDOW_SEC));
        if (count($conn->messages) >= self::RATE_LIMIT) {
            return true;
        }
        $conn->messages[] = $now;

        return false;
    }

    private function rateLimited(string $room, string $identity): bool
    {
        $now = $this->now();
        // Периодическая чистка: при 500 участниках × 6 сообщений/10 с массив растёт на десятки тысяч floats/час.
        // Чистка запускается при каждом 100-м обращении к комнате, а не только при > 2000: маленькие комнаты тоже не копят мусор.
        if (!isset($this->stampsCleanup[$room])) {
            $this->stampsCleanup[$room] = 0;
        }
        if (++$this->stampsCleanup[$room] >= 100) {
            $this->stampsCleanup[$room] = 0;
            $this->stamps[$room] = array_filter(
                $this->stamps[$room] ?? [],
                fn (array $t) => $t !== [] && $now - end($t) < self::RATE_WINDOW_SEC
            );
        }
        $recent = array_values(array_filter($this->stamps[$room][$identity] ?? [], fn (float $t) => $now - $t < self::RATE_WINDOW_SEC));
        if (count($recent) >= self::RATE_LIMIT) {
            $this->stamps[$room][$identity] = $recent;

            return true;
        }
        $recent[] = $now;
        $this->stamps[$room][$identity] = $recent;

        return false;
    }

    // ------------------------------------------------------------------ руки и слово

    /** Поднятая рука: студент просит слово, повторный сигнал её опускает. */
    private function hand(ChatConnection $conn, string $room, ?bool $explicit = null): void
    {
        if ($conn->room === null || $conn->room !== $room) {
            return;
        }
        if ($conn->userId === null) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Гости только читают чат: войдите в аккаунт, чтобы просить слово.']);

            return;
        }
        $who = $this->identity($conn);
        $want = $explicit !== null ? $explicit : ! isset($this->hands[$room][$who]);
        if ($want) {
            $this->hands[$room][$who] = true;
        } else {
            unset($this->hands[$room][$who]);
        }
        $this->deliver($room, ['type' => 'hand', 'room' => $room, 'from' => $who, 'userName' => $conn->name, 'raised' => isset($this->hands[$room][$who])]);
        $this->presence($room);
    }

    /** Ведущий передаёт или забирает слово: рука опускается, права публикации WebRTC обновляются. */
    private function floor(ChatConnection $conn, array $msg, string $room): void
    {
        if ($conn->room !== $room) {
            return;
        }
        if (! $conn->moderator) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Передавать слово может только ведущий.']);

            return;
        }
        $target = $this->target($msg);
        if ($target === '') {
            return;
        }
        $grant = array_key_exists('grant', $msg) ? (bool) $msg['grant'] : true;
        unset($this->hands[$room][$target]);
        if ($grant) {
            $this->speakers[$room][$target] = true;
        } else {
            unset($this->speakers[$room][$target]);
        }
        foreach ($this->rooms[$room] ?? [] as $c) {
            if ($this->identity($c) === $target) {
                $c->canPublish = $c->moderator || $grant;
                if (! $c->canPublish) {
                    $c->media = ['cam' => false, 'mic' => false, 'screen' => false];
                }
            }
        }
        $this->deliver($room, [
            'type' => 'floor',
            'room' => $room,
            'to' => $target,
            'by' => $conn->name,
            'granted' => $grant,
            'speakers' => array_map('strval', array_keys($this->speakers[$room] ?? [])),
        ]);
        $this->presence($room);
    }

    // ------------------------------------------------------------------ WebRTC сигналинг

    private function relayRtc(ChatConnection $conn, array $msg, string $room): void
    {
        if ($conn->room !== $room || $conn->userId === null || $conn->kind !== 'rtc') {
            return;
        }
        $to = isset($msg['to']) && is_string($msg['to']) ? Text::sliceUtf16($msg['to'], 64) : '';
        if ($to === '' || $to === $conn->id) {
            return;
        }
        $target = $this->rooms[$room][$to] ?? null;
        if ($target === null || $target->kind !== 'rtc') {
            return;
        }
        $type = (string) ($msg['type'] ?? '');
        $payload = [
            'type' => $type,
            'room' => $room,
            'from' => $conn->id,
            'fromUserId' => $conn->userId,
            'fromName' => $conn->name,
            'fromModerator' => $conn->moderator,
            'fromCanPublish' => $conn->canPublish,
        ];
        if ($type === 'rtc-offer' || $type === 'rtc-answer') {
            if ($type === 'rtc-offer' && ! $conn->canPublish && ! $target->canPublish) {
                return;
            }
            $sdp = $msg['sdp'] ?? null;
            if (! is_array($sdp) || ! is_string($sdp['type'] ?? null) || ! is_string($sdp['sdp'] ?? null)) {
                return;
            }
            if (! in_array($sdp['type'], ['offer', 'answer', 'pranswer', 'rollback'], true) || strlen($sdp['sdp']) > 52000) {
                return;
            }
            $payload['sdp'] = ['type' => $sdp['type'], 'sdp' => $sdp['sdp']];
        } elseif ($type === 'rtc-ice') {
            $cand = $msg['candidate'] ?? null;
            if ($cand !== null && (! is_array($cand) || ! is_string($cand['candidate'] ?? null) || strlen($cand['candidate']) > 2048)) {
                return;
            }
            $payload['candidate'] = $cand === null ? null : [
                'candidate' => $cand['candidate'],
                'sdpMid' => isset($cand['sdpMid']) && is_string($cand['sdpMid']) ? Text::sliceUtf16($cand['sdpMid'], 64) : null,
                'sdpMLineIndex' => isset($cand['sdpMLineIndex']) && is_int($cand['sdpMLineIndex']) ? $cand['sdpMLineIndex'] : null,
                'usernameFragment' => isset($cand['usernameFragment']) && is_string($cand['usernameFragment']) ? Text::sliceUtf16($cand['usernameFragment'], 64) : null,
            ];
        } elseif ($type === 'rtc-request') {
            $payload['reason'] = isset($msg['reason']) && is_string($msg['reason']) ? Text::sliceUtf16($msg['reason'], 32) : 'sync';
        } else {
            return;
        }
        $target->send($payload);
    }

    private function updateRtcMedia(ChatConnection $conn, array $msg, string $room): void
    {
        if ($conn->room !== $room || $conn->userId === null || $conn->kind !== 'rtc') {
            return;
        }
        $streamId = function ($val): ?string {
            if (! is_string($val) || $val === '') {
                return null;
            }

            return Text::sliceUtf16($val, 64);
        };
        $conn->media = $conn->canPublish ? [
            'cam' => ! empty($msg['cam']),
            'mic' => ! empty($msg['mic']),
            'screen' => ! empty($msg['screen']),
            'camStreamId' => ! empty($msg['cam']) ? $streamId($msg['camStreamId'] ?? null) : null,
            'screenStreamId' => ! empty($msg['screen']) ? $streamId($msg['screenStreamId'] ?? null) : null,
        ] : ['cam' => false, 'mic' => false, 'screen' => false, 'camStreamId' => null, 'screenStreamId' => null];

        $this->deliverRtc($room, [
            'type' => 'rtc-media',
            'room' => $room,
            'peerId' => $conn->id,
            'userId' => $conn->userId,
            'canPublish' => $conn->canPublish,
            'media' => $conn->media,
        ], $conn->id);
    }

    /** @return list<array<string, mixed>> */
    private function rtcIceServers(): array
    {
        $stuns = array_key_exists('stun_urls', $this->webrtc)
            ? (array) $this->webrtc['stun_urls']
            : ['stun:stun.sipnet.ru:3478', 'stun:stun.zadarma.com:3478'];
        $servers = [];
        $validStuns = array_values(array_filter(array_map('strval', $stuns), fn (string $u) => $u !== ''));
        if ($validStuns !== []) {
            $servers[] = ['urls' => $validStuns];
        }
        $turn = isset($this->webrtc['turn_url']) ? trim((string) $this->webrtc['turn_url']) : '';
        if ($turn !== '') {
            $entry = ['urls' => $turn];
            if (! empty($this->webrtc['turn_user'])) {
                $entry['username'] = (string) $this->webrtc['turn_user'];
            }
            if (! empty($this->webrtc['turn_credential'])) {
                $entry['credential'] = (string) $this->webrtc['turn_credential'];
            }
            $servers[] = $entry;
        }

        return $servers;
    }

    /** @return array<string, mixed> */
    private function rtcPeerInfo(ChatConnection $c): array
    {
        return [
            'peerId' => $c->id,
            'userId' => $c->userId,
            'name' => $c->name,
            'role' => $c->role,
            'moderator' => $c->moderator,
            'canPublish' => $c->canPublish,
            'media' => $c->media,
        ];
    }

    /** @return list<array<string, mixed>> */
    private function rtcPeers(string $room, ?string $exceptId = null): array
    {
        $out = [];
        foreach ($this->rooms[$room] ?? [] as $c) {
            if ($c->kind === 'rtc' && $c->id !== $exceptId) {
                $out[] = $this->rtcPeerInfo($c);
            }
        }

        return $out;
    }

    private function deliverRtc(string $room, array $payload, ?string $exceptId = null): void
    {
        $recipients = $this->rooms[$room] ?? [];
        if ($recipients === []) {
            return;
        }
        $json = ChatConnection::encode($payload);
        foreach ($recipients as $conn) {
            if ($conn->kind === 'rtc' && $conn->id !== $exceptId) {
                $conn->sendRaw($json);
            }
        }
    }

    // ------------------------------------------------------------------ модерация

    private function mod(ChatConnection $conn, array $msg, string $room): void
    {
        if ($conn->room !== $room) {
            return;
        }
        if (! $conn->moderator) {
            $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Нет прав модератора.']);

            return;
        }
        $action = isset($msg['action']) && is_scalar($msg['action']) ? (string) $msg['action'] : '';

        if ($action === 'delete') {
            $messageId = isset($msg['messageId']) && is_scalar($msg['messageId']) ? Text::sliceUtf16((string) $msg['messageId'], 64) : '';
            $webinar = $this->webinar($room);
            if ($webinar === null || $messageId === '') {
                return;
            }
            $this->db(fn () => DB::table('webinar_messages')
                ->where('id', $messageId)->where('webinar_id', $webinar['id'])
                ->update(['deleted_at' => Carbon::now('UTC')->format('Y-m-d H:i:s.v')]));
            $this->deliver($room, ['type' => 'mod', 'room' => $room, 'action' => 'delete', 'messageId' => $messageId, 'by' => $conn->name]);

            return;
        }

        $target = $this->target($msg);
        if ($target === '') {
            return;
        }
        // Ведущего и администратора нельзя ни приглушить, ни отключить (иначе модератор заставил бы замолчать ведущего по id из presence).
        if ($action === 'mute' || $action === 'ban') {
            foreach ($this->rooms[$room] ?? [] as $c) {
                if ($c->moderator && $this->identity($c) === $target) {
                    $conn->send(['type' => 'error', 'room' => $room, 'text' => 'Ведущего и администратора нельзя приглушить или отключить.']);

                    return;
                }
            }
        }
        switch ($action) {
            case 'mute':
                $this->flag($this->muted, $room, $target);
                $this->saveFlag($room, 'mute', $target, true);
                break;
            case 'ban':
                $this->flag($this->banned, $room, $target);
                $this->saveFlag($room, 'ban', $target, true);
                unset($this->speakers[$room][$target], $this->hands[$room][$target]);
                $kicked = array_filter($this->rooms[$room] ?? [], fn (ChatConnection $c) => $this->identity($c) === $target);
                $this->deliver($room, ['type' => 'mod', 'room' => $room, 'action' => $action, 'target' => $target, 'by' => $conn->name]);
                foreach ($kicked as $c) {
                    $this->leaveRoom($c);
                }

                return;
            case 'unmute':
                unset($this->muted[$room][$target]);
                $this->saveFlag($room, 'mute', $target, false);
                break;
            case 'unban':
                unset($this->banned[$room][$target]);
                $this->saveFlag($room, 'ban', $target, false);
                break;
            default:
                return;
        }
        $this->deliver($room, ['type' => 'mod', 'room' => $room, 'action' => $action, 'target' => $target, 'by' => $conn->name]);
    }

    /** Баны и мьюты комнаты из базы: они переживают перезапуск процесса (раньше жили только в памяти и терялись). */
    private function loadFlags(string $room, string $webinarId): void
    {
        if (isset($this->flagsLoaded[$room])) {
            return;
        }
        foreach ($this->db(fn () => DB::table('webinar_chat_flags')->where('webinar_id', $webinarId)->get(['kind', 'target'])) as $row) {
            if ($row->kind === 'ban') {
                $this->flag($this->banned, $room, $row->target);
            } else {
                $this->flag($this->muted, $room, $row->target);
            }
        }
        $this->flagsLoaded[$room] = true;
    }

    private function saveFlag(string $room, string $kind, string $target, bool $on): void
    {
        $webinar = $this->webinar($room);
        if ($webinar === null) {
            return;
        }
        $this->db(function () use ($webinar, $kind, $target, $on): void {
            $where = ['webinar_id' => $webinar['id'], 'kind' => $kind, 'target' => $target];
            if ($on) {
                DB::table('webinar_chat_flags')->insertOrIgnore($where + ['id' => (string) \App\Support\Uuid7::make(), 'created_at' => Carbon::now('UTC')->format('Y-m-d H:i:s.v')]);
            } else {
                DB::table('webinar_chat_flags')->where($where)->delete();
            }
        });
    }

    /** @param array<string, array<string, true>> $bucket */
    private function flag(array &$bucket, string $room, string $target): void
    {
        if (count($bucket[$room] ?? []) < self::MAX_FLAGGED_PER_ROOM) {
            $bucket[$room][$target] = true;
        }
    }

    private function target(array $msg): string
    {
        return isset($msg['target']) && is_scalar($msg['target']) ? Text::sliceUtf16((string) $msg['target'], self::MAX_NAME) : '';
    }

    // ------------------------------------------------------------------ рассылка

    private function presence(string $room): void
    {
        if ($this->scheduler === null) {
            $this->broadcastPresence($room);

            return;
        }
        if (isset($this->presencePending[$room])) {
            return; // уже запланирована: в неё попадёт и это изменение
        }
        $this->presencePending[$room] = true;
        $delay = min(2.0, max(0.25, count($this->rooms[$room] ?? []) * 0.002));
        ($this->scheduler)($delay, function () use ($room): void {
            unset($this->presencePending[$room]);
            $this->broadcastPresence($room);
        });
    }

    private function broadcastPresence(string $room): void
    {
        $members = array_values(array_filter($this->rooms[$room] ?? [], fn (ChatConnection $c) => $c->kind === 'chat'));
        $count = count($members);
        if ($count > self::PRESENCE_LIST_MAX) {
            // Поимённо — ведущие и поднявшие руку (они нужны всегда), затем остальные в порядке входа; `count` остаётся точным.
            $hands = $this->hands[$room] ?? [];
            usort($members, fn (ChatConnection $a, ChatConnection $b) => [$b->moderator, isset($hands[$this->identity($b)])] <=> [$a->moderator, isset($hands[$this->identity($a)])]);
            $members = array_slice($members, 0, self::PRESENCE_LIST_MAX);
        }
        $users = array_map(fn (ChatConnection $c) => ['id' => $c->userId, 'name' => $c->name, 'role' => $c->role], $members);
        // Руки добавляются к presence: клиент рисует список желающих выйти на связь.
        $this->deliver($room, ['type' => 'presence', 'room' => $room, 'count' => $count, 'users' => $users, 'hands' => array_map('strval', array_keys($this->hands[$room] ?? []))] + ($count > self::PRESENCE_LIST_MAX ? ['truncated' => true] : []));
    }

    private function roster(string $room): array
    {
        $chatCount = count(array_filter($this->rooms[$room] ?? [], fn (ChatConnection $c) => $c->kind === 'chat'));

        return [
            'online' => $chatCount,
            'muted' => array_map('strval', array_keys($this->muted[$room] ?? [])),
            'banned' => array_map('strval', array_keys($this->banned[$room] ?? [])),
            'hands' => array_map('strval', array_keys($this->hands[$room] ?? [])),
        ];
    }

    private function deliver(string $room, array $payload, ?string $exceptId = null): void
    {
        $recipients = $this->rooms[$room] ?? [];
        if ($recipients === []) {
            return;
        }
        $json = ChatConnection::encode($payload); // один раз на всех: в комнате на 500 человек это 500 кодирований меньше на каждый кадр
        foreach ($recipients as $conn) {
            if ($conn->id !== $exceptId) {
                $conn->sendRaw($json);
            }
        }
    }

    /** Стабильный идентификатор участника для модерации: id пользователя, иначе имя. */
    private function identity(ChatConnection $conn): string
    {
        $v = $conn->userId ?? $conn->name;

        return ($v === null || $v === '') ? 'Гость' : $v;
    }

    private function now(): float
    {
        return $this->clock !== null ? ($this->clock)() : microtime(true);
    }

    /** Процесс живёт неделями: потерянное соединение с MySQL восстанавливается одной повторной попыткой.
     * @return mixed */
    private function db(Closure $fn)
    {
        try {
            return $fn();
        } catch (Throwable $e) {
            if (strpos(strtolower($e->getMessage()), 'gone away') === false && strpos(strtolower($e->getMessage()), 'lost connection') === false) {
                throw $e;
            }
            DB::reconnect();

            return $fn();
        }
    }
}
