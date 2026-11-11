<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use App\Models\Webinar;
use App\Models\WebinarAttendance;
use App\Services\FileLinks;
use App\Services\FileStorage;
use App\Services\VideoPipeline;
use App\Services\JitsiTokens;
use App\Jobs\SendCourseNotification;
use App\Services\Notifications;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Input;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Вебинары, HTTP-часть (backend/src/routes/webinars.ts). Отличия от Node (docs/PHP_DESIGN.md, D2):
 * вебинар создаёт владелец курса или администратор (R5); список /webinars содержит только доступные пользователю
 * вебинары (в Node его получали все вместе с именами комнат, R6); ссылка на запись подписана; запись принимает
 * только видео и аудио; неверные даты и типы — 400, несуществующие сущности — 404.
 * Лимит зрителей, шаг heartbeat и тексты ответов — как в Node. Чат (/ws) работает отдельным процессом (блок 2.8, WebSocket).
 */
class WebinarController extends Controller
{
    /**
     * @readonly
     */
    private Notifications $notifications;
    /**
     * @readonly
     */
    private JitsiTokens $jitsi;
    private const MAX_ATTENDEES = 500;
    public const POLL_OPTIONS = ['Да, понятно', 'Частично', 'Нужен разбор'];
    private const HEARTBEAT_CAP_SEC = 120;

    private const WINDOW_BEFORE_SEC = 900;

    private const WINDOW_AFTER_SEC = 1800;
    private const ACTIVE_WINDOW_SEC = 180;
    private const MAX_RECORDING = 4 * 1024 * 1024 * 1024;
    private const RECORDING_EXT = ['mp4', 'webm', 'mkv', 'mov', 'm4v', 'ogv', 'ogg', 'mp3', 'm4a', 'wav', 'aac', 'flac', 'mpeg', 'mpg', 'avi', '3gp', 'wmv', 'ts', 'mts', 'opus', 'oga', 'weba'];

    public function __construct(Notifications $notifications, JitsiTokens $jitsi)
    {
        $this->notifications = $notifications;
        $this->jitsi = $jitsi;
    }

    // ------------------------------------------------------------------ вебинары

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $enrolled = DB::table('enrollments')->where('user_id', $user->id)->select('course_id');
        $webinars = Webinar::query()
            ->when($user->role !== 'ADMIN', fn ($q) => $q->where(fn ($w) => $w->where('teacher_id', $user->id)->orWhereIn('course_id', $enrolled)->orWhereIn('course_id', DB::table('courses')->where('teacher_id', $user->id)->select('id'))))
            ->with(['course:id,title', 'teacher:id,full_name'])
            ->orderBy('start_time')->orderBy('id')->get();

        return response()->json($webinars->map(fn (Webinar $w) => self::withRelations($w))->all());
    }

    public function store(Request $request): JsonResponse
    {
        $courseId = $request->json('courseId');
        $title = $request->json('title');
        if (! is_string($courseId) || ! is_string($title) || Text::trim($title) === '' || mb_strlen($title) > 255 || ! Text::valid($title)) {
            return response()->json(['error' => 'Укажите курс и название вебинара (до 255 символов)'], 400);
        }
        $start = Input::isoDate($request->json('startTime'));
        $end = Input::isoDate($request->json('endTime'));
        if ($start === null || $end === null || $end->lessThanOrEqualTo($start)) {
            return response()->json(['error' => 'Укажите дату начала и окончания в формате ISO 8601; окончание должно быть позже начала'], 400);
        }
        $course = Course::query()->find($courseId);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $course)) {
            return response()->json(['error' => 'Вебинары создаёт владелец курса или администратор'], 403);
        }

        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $request->user()->id,
            'title' => Text::trim($title),
            'room_name' => 'skillup-'.bin2hex(random_bytes(6)),
            'start_time' => $start,
            'end_time' => $end,
        ]);
        $webinar->save();

        $when = $start->copy()->setTimezone((string) config('skillup.display_timezone'))->format('d.m.Y, H:i:s');
        SendCourseNotification::dispatch($course->id, 'WEBINAR_NEW', "Новый вебинар: {$webinar->title}", "Начало: {$when}", "/webinars/{$webinar->id}", $request->user()->id);

        return response()->json(Camel::keys($webinar->refresh()->toArray()));
    }

    public function live(Request $request, string $id): JsonResponse
    {
        $webinar = Webinar::query()->find($id);
        if ($webinar === null) {
            return response()->json(['error' => 'Вебинар не найден'], 404);
        }
        if (! self::privileged($webinar, $request->user())) {
            return response()->json(['error' => 'Эфиром управляет только ведущий вебинара'], 403);
        }
        // Только настоящий булев тип: раньше «true» строкой, число и пустое тело молча выключали эфир.
        if (! is_bool($request->json('isLive'))) {
            return response()->json(['error' => 'Поле isLive должно быть true или false'], 400);
        }
        $webinar->forceFill(['is_live' => $request->json('isLive')])->save();

        return response()->json(Camel::keys($webinar->refresh()->toArray()));
    }

    public function token(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id);
        if ($denied) {
            return $denied;
        }
        $user = $request->user();
        $privileged = self::privileged($webinar, $user);

        // Токен выдаётся только своему Jitsi с проверкой токенов: публичный инстанс пускает без него,
        // а пустая строка сообщает фронтенду, что jwt передавать не нужно.
        return response()->json([
            'token' => config('skillup.jitsi.token')
                ? $this->jitsi->generate(['id' => $user->id, 'name' => $user->full_name, 'email' => $user->email], $webinar->room_name, $privileged)
                : '',
            'roomName' => $webinar->room_name,
            'domain' => (string) config('skillup.jitsi.domain'),
            'isTeacher' => $privileged,
            'recordingUrl' => self::recordingUrl($webinar),
            'isLive' => (bool) $webinar->is_live,
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id, ['course:id,title', 'teacher:id,full_name']);
        if ($denied) {
            return $denied;
        }
        $active = WebinarAttendance::query()->where('webinar_id', $id)->whereNull('left_at')->where('last_seen_at', '>=', now('UTC')->subSeconds(self::ACTIVE_WINDOW_SEC))->count();

        return response()->json(self::withRelations($webinar) + [
            'recordingUrl' => self::recordingUrl($webinar),
            'activeAttendees' => $active,
            'maxAttendees' => self::MAX_ATTENDEES,
            'canModerate' => self::privileged($webinar, $request->user()),
        ]);
    }

    // ------------------------------------------------------------------ посещаемость

    /** Heartbeat при входе и во время вебинара: учитывает время не больше 120 с за шаг. */
    public function attendance(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id);
        if ($denied) {
            return $denied;
        }
        $user = $request->user();

        return DB::transaction(function () use ($webinar, $user) {
            // Блокировка вебинара: две первые отметки одного участника не создадут две строки.
            Webinar::query()->whereKey($webinar->id)->lockForUpdate()->first();
            $now = Carbon::now('UTC');
            $existing = WebinarAttendance::query()->where('webinar_id', $webinar->id)->where('user_id', $user->id)->orderBy('joined_at')->first();

            if ($existing === null && ! self::privileged($webinar, $user)) {
                $active = WebinarAttendance::query()->where('webinar_id', $webinar->id)->where('user_id', '!=', $user->id)->whereNull('left_at')
                    ->where('last_seen_at', '>=', $now->copy()->subSeconds(self::ACTIVE_WINDOW_SEC))->count();
                if ($active >= self::MAX_ATTENDEES) {
                    return response()->json(['error' => 'Вебинар заполнен (лимит '.self::MAX_ATTENDEES.' зрителей)'], 409);
                }
            }

            if ($existing !== null) {
                $existing->forceFill([
                    // После выхода (left_at) отсутствие не засчитывается: прирост только если участник был на связи.
                    'duration_sec' => $existing->duration_sec + ($existing->left_at === null ? self::elapsed($existing, $now, $webinar) : 0),
                    'last_seen_at' => $now,
                    'left_at' => null,
                ])->save();

                return response()->json(['attendanceId' => $existing->id, 'durationSec' => $existing->duration_sec]);
            }

            $created = (new WebinarAttendance)->forceFill(['webinar_id' => $webinar->id, 'user_id' => $user->id, 'joined_at' => $now, 'last_seen_at' => $now]);
            $created->save();

            return response()->json(['attendanceId' => $created->id, 'durationSec' => 0], 201);
        });
    }

    public function leave(Request $request, string $id): JsonResponse
    {
        $webinar = Webinar::query()->find($id);
        $existing = WebinarAttendance::query()->where('webinar_id', $id)->where('user_id', $request->user()->id)->orderBy('joined_at')->first();
        if ($existing === null || $webinar === null) {
            return response()->json(['ok' => true]);
        }
        $now = Carbon::now('UTC');
        $existing->forceFill(['duration_sec' => $existing->duration_sec + self::elapsed($existing, $now, $webinar), 'last_seen_at' => $now, 'left_at' => $now])->save();

        return response()->json(['ok' => true, 'durationSec' => $existing->duration_sec]);
    }

    public function report(Request $request, string $id): JsonResponse
    {
        $webinar = Webinar::query()->find($id);
        if ($webinar === null) {
            return response()->json(['error' => 'Вебинар не найден'], 404);
        }
        if (! self::privileged($webinar, $request->user())) {
            return response()->json(['error' => 'Отчёт доступен только ведущему вебинара'], 403);
        }

        $rows = WebinarAttendance::query()->where('webinar_id', $id)->with('user:id,full_name,email,role')->orderByDesc('duration_sec')->orderBy('joined_at')->get();
        $participants = $rows->map(fn (WebinarAttendance $r) => [
            'userId' => $r->user_id,
            'fullName' => $r->user->full_name,
            'email' => $r->user->email,
            'role' => $r->user->role,
            'joinedAt' => ApiDate::format($r->joined_at),
            'leftAt' => $r->left_at ? ApiDate::format($r->left_at) : null,
            'durationSec' => $r->duration_sec,
            'attended' => $r->duration_sec > 0,
        ])->all();
        $durations = array_column($participants, 'durationSec');
        $total = count($participants);
        $sum = array_sum($durations);

        return response()->json([
            'webinar' => ['id' => $webinar->id, 'title' => $webinar->title, 'startTime' => ApiDate::format($webinar->start_time), 'endTime' => ApiDate::format($webinar->end_time), 'isLive' => (bool) $webinar->is_live],
            'summary' => [
                'invited' => Enrollment::query()->where('course_id', $webinar->course_id)->count(),
                'totalParticipants' => $total,
                'attendedCount' => count(array_filter($participants, fn ($p) => $p['attended'])),
                'avgDurationSec' => $total ? (int) round($sum / $total) : 0,
                'maxDurationSec' => $durations ? max($durations) : 0,
                'totalHours' => round($sum / 3600 * 10) / 10,
            ],
            'participants' => $participants,
        ]);
    }

    // ------------------------------------------------------------------ опрос и чат

    public function poll(Request $request, string $id): JsonResponse
    {
        [, $denied] = $this->load($request, $id);

        return $denied ?? response()->json($this->pollResult($id, $request->user()->id));
    }

    public function vote(Request $request, string $id): JsonResponse
    {
        [, $denied] = $this->load($request, $id);
        if ($denied) {
            return $denied;
        }
        // Number(optionIndex) + Number.isInteger: число или число в строке, целое, в пределах вариантов.
        $number = $request->json()->has('optionIndex') ? Input::jsNumber($request->json('optionIndex')) : NAN; // Number(undefined) = NaN
        if (is_nan($number) || floor($number) != $number || $number < 0 || $number >= count(self::POLL_OPTIONS)) {
            return response()->json(['error' => 'Некорректный вариант ответа'], 400);
        }
        $userId = $request->user()->id;
        DB::table('webinar_poll_votes')->upsert(
            [['id' => (string) \App\Support\Uuid7::make(), 'webinar_id' => $id, 'user_id' => $userId, 'option_index' => (int) $number, 'created_at' => Carbon::now('UTC')->format('Y-m-d H:i:s.v')]],
            ['webinar_id', 'user_id'],
            ['option_index'],
        );

        return response()->json($this->pollResult($id, $userId));
    }

    public function messages(Request $request, string $id): JsonResponse
    {
        [, $denied] = $this->load($request, $id);
        if ($denied) {
            return $denied;
        }
        $rows = DB::table('webinar_messages')->where('webinar_id', $id)->orderBy('created_at')->orderBy('id')->limit(300)->get();

        return response()->json($rows->map(fn ($m) => [
            'id' => $m->id,
            'from' => $m->author_name,
            'role' => $m->role,
            'text' => $m->deleted_at ? null : $m->text,
            'at' => ApiDate::format(Carbon::parse($m->created_at, 'UTC')),
            'deleted' => $m->deleted_at !== null,
        ])->all());
    }

    // ------------------------------------------------------------------ запись

    public function uploadRecording(Request $request, string $id): JsonResponse
    {
        $file = $request->file('file');
        if ($file === null || is_array($file)) {
            return response()->json(['error' => 'Файл записи не загружен'], 400);
        }
        $webinar = Webinar::query()->find($id);
        if ($webinar === null) {
            return response()->json(['error' => 'Вебинар не найден'], 404);
        }
        if (! self::privileged($webinar, $request->user())) {
            return response()->json(['error' => 'Загружать запись может только ведущий вебинара'], 403);
        }
        if ($error = FileStorage::rejection($file, self::MAX_RECORDING)) {
            return response()->json(['error' => $error], $error === 'Файл слишком большой' ? 413 : 400);
        }
        $ext = strtolower(pathinfo($file->getClientOriginalName(), PATHINFO_EXTENSION)) ?: 'mp4';
        if (! in_array($ext, self::RECORDING_EXT, true)) {
            return response()->json(['error' => 'Запись должна быть видео- или аудиофайлом ('.implode(', ', self::RECORDING_EXT).')'], 400);
        }

        if ($file->getSize() === 0) {
            return response()->json(['error' => 'Файл записи пустой'], 400);
        }
        // Содержимое, а не только расширение: текстовый файл с именем «a.mp4» записью не является (если ffprobe не установлен, проверить нельзя).
        $formats = VideoPipeline::containerFormats($file->getRealPath());
        if ($formats !== null && ($formats === [] || array_diff($formats, VideoPipeline::RECORDING_FORMATS) !== [])) {
            return response()->json(['error' => 'Файл не распознан как видео или аудио'], 400);
        }

        $key = "recordings/{$webinar->id}.{$ext}";
        // Под блокировкой вебинара: параллельные загрузки не оставляют файлов-сирот.
        DB::transaction(function () use ($webinar, $file, $ext, $key) {
            Webinar::query()->whereKey($webinar->id)->lockForUpdate()->first();
            FileStorage::disk()->putFileAs('recordings', $file, "{$webinar->id}.{$ext}");
            $webinar->forceFill(['recording_s3_key' => $key])->save();
            self::purgeRecordings($webinar->id, $key);
        });

        return response()->json(['ok' => true, 'recordingUrl' => FileLinks::sign(FileStorage::url($key)), 'key' => $key]);
    }

    public function deleteRecording(Request $request, string $id): JsonResponse
    {
        $webinar = Webinar::query()->find($id);
        if ($webinar === null) {
            return response()->json(['error' => 'Вебинар не найден'], 404);
        }
        if (! self::privileged($webinar, $request->user())) {
            return response()->json(['error' => 'Удалять запись может только ведущий вебинара'], 403);
        }
        DB::transaction(function () use ($webinar) {
            Webinar::query()->whereKey($webinar->id)->lockForUpdate()->first();
            $webinar->forceFill(['recording_s3_key' => null])->save();
            self::purgeRecordings($webinar->id);
        });

        return response()->json(['ok' => true]);
    }

    public function recording(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id);

        return $denied ?? response()->json(['recordingUrl' => self::recordingUrl($webinar)]);
    }

    // ------------------------------------------------------------------ общее

    /** Удаляет файлы записи вебинара (recordings/<id>.*), кроме $except. */
    private static function purgeRecordings(string $webinarId, ?string $except = null): void
    {
        foreach (FileStorage::disk()->files('recordings') as $path) {
            if (strncmp(basename($path), $webinarId.'.', strlen($webinarId.'.')) === 0 && $path !== $except) {
                FileStorage::disk()->delete($path);
            }
        }
    }

    /** Ведущий вебинара, владелец его курса или администратор. */
    private static function privileged(Webinar $w, User $user): bool
    {
        return $user->role === 'ADMIN' || $w->teacher_id === $user->id || DB::table('courses')->where('id', $w->course_id)->value('teacher_id') === $user->id;
    }

    /**
     * Вебинар и доступ к нему: ведущий, администратор или записанный на курс. [вебинар, ответ-отказ|null].
     *
     * @return array{0: ?Webinar, 1: ?JsonResponse}
     */
    private function load(Request $request, string $id, array $with = []): array
    {
        $webinar = Webinar::query()->with($with)->find($id);
        if ($webinar === null) {
            return [null, response()->json(['error' => 'Вебинар не найден'], 404)];
        }
        $user = $request->user();
        if (! self::privileged($webinar, $user) && ! CourseAccess::isEnrolled($user, $webinar->course_id)) {
            return [null, response()->json(['error' => 'Нет доступа к вебинару'], 403)];
        }

        return [$webinar, null];
    }

    /**
     * Время на связи с прошлого сигнала: не больше 120 с за шаг и только внутри окна вебинара
     * (за 15 минут до начала и 30 минут после окончания). Сигналы вне окна ничего не прибавляют.
     */
    private static function elapsed(WebinarAttendance $a, Carbon $now, Webinar $webinar): int
    {
        $from = Carbon::instance($webinar->start_time)->subSeconds(self::WINDOW_BEFORE_SEC);
        $to = Carbon::instance($webinar->end_time)->addSeconds(self::WINDOW_AFTER_SEC);
        $start = $a->last_seen_at->greaterThan($from) ? $a->last_seen_at : $from;
        $end = $now->lessThan($to) ? $now : $to;

        return min(max(0, (int) $start->diffInSeconds($end, false)), self::HEARTBEAT_CAP_SEC);
    }

    private static function recordingUrl(Webinar $w): ?string
    {
        return $w->recording_s3_key ? FileLinks::sign(FileStorage::url($w->recording_s3_key)) : null;
    }

    /** Вебинар в форме Prisma с вложенными course {title} и teacher {fullName}. */
    private static function withRelations(Webinar $w): array
    {
        $data = Camel::keys($w->toArray());
        $data['course'] = ['title' => $w->course->title];
        $data['teacher'] = ['fullName' => $w->teacher->full_name];

        return $data;
    }

    /** @return array{options: list<string>, counts: list<int>, total: int, percentages: list<int>, myVote: ?int} */
    private function pollResult(string $webinarId, string $userId): array
    {
        $votes = DB::table('webinar_poll_votes')->where('webinar_id', $webinarId)->get(['option_index', 'user_id']);
        $counts = array_map(fn ($i) => $votes->where('option_index', $i)->count(), array_keys(self::POLL_OPTIONS));
        $total = array_sum($counts);
        $myVote = $votes->firstWhere('user_id', $userId);

        return [
            'options' => self::POLL_OPTIONS,
            'counts' => $counts,
            'total' => $total,
            'percentages' => array_map(fn ($c) => $total ? (int) round($c / $total * 100) : 0, $counts),
            'myVote' => $myVote === null ? null : $myVote->option_index,
        ];
    }
}
