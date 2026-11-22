<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\WebinarStoreRequest;
use App\Http\Requests\WebinarUpdateRequest;
use App\Http\Resources\WebinarPayload;
use App\Jobs\SendCourseNotification;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use App\Models\Webinar;
use App\Models\WebinarAttendance;
use App\Services\AttendanceService;
use App\Services\FileLinks;
use App\Services\FileStorage;
use App\Services\JitsiTokens;
use App\Services\VideoPipeline;
use App\Support\Input;
use App\Support\Role;
use App\Support\Uuid7;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Вебинары, HTTP-часть (backend/src/routes/webinars.ts). Отличия от Node (docs/PHP_DESIGN.md, D2):
 * вебинар создаёт владелец курса или администратор (R5); список /webinars содержит только доступные пользователю
 * вебинары (R6); ссылка на запись подписана; запись принимает только видео и аудио; неверные даты и типы — 400,
 * несуществующие сущности — 404. Чат (/ws) работает отдельным процессом (WebinarHub).
 */
class WebinarController extends Controller
{
    /** @var array<string, ?string> */
    private static array $courseTeacherCache = [];

    private static ?int $cacheRequestId = null;

    /**
     * @readonly
     */
    private JitsiTokens $jitsi;

    private AttendanceService $attendanceService;

    public const POLL_OPTIONS = ['Да, понятно', 'Частично', 'Нужен разбор'];

    private const MAX_RECORDING = 4 * 1024 * 1024 * 1024;

    private const RECORDING_EXT = ['mp4', 'webm', 'mkv', 'mov', 'm4v', 'ogv', 'ogg', 'mp3', 'm4a', 'wav', 'aac', 'flac', 'mpeg', 'mpg', 'avi', '3gp', 'wmv', 'ts', 'mts', 'opus', 'oga', 'weba'];

    public function __construct(JitsiTokens $jitsi, AttendanceService $attendanceService)
    {
        $this->jitsi = $jitsi;
        $this->attendanceService = $attendanceService;
    }

    // ------------------------------------------------------------------ вебинары

    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $enrolled = DB::table('enrollments')->where('user_id', $user->id)->select('course_id');
        $webinars = Webinar::query()
            ->when($user->role !== Role::ADMIN, fn ($q) => $q->where(fn ($w) => $w->where('teacher_id', $user->id)->orWhereIn('course_id', $enrolled)->orWhereIn('course_id', DB::table('courses')->where('teacher_id', $user->id)->select('id'))))
            ->with(['course:id,title', 'teacher:id,full_name'])
            ->orderBy('start_time')->orderBy('id')->limit(500)->get();

        return response()->json($webinars->map(fn (Webinar $w) => WebinarPayload::withRelations($w))->all());
    }

    public function store(WebinarStoreRequest $request): JsonResponse
    {
        $course = Course::query()->find($request->courseId());
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('create', [Webinar::class, $course])) {
            return response()->json(['error' => 'Вебинары создаёт владелец курса или администратор'], 403);
        }

        $start = $request->startTime();
        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $user->id,
            'title' => $request->cleanTitle(),
            'room_name' => 'skillup-'.bin2hex(random_bytes(6)),
            'start_time' => $start,
            'end_time' => $request->endTime(),
        ]);
        $webinar->save();

        $when = $start->copy()->setTimezone((string) config('skillup.display_timezone'))->format('d.m.Y, H:i:s');
        SendCourseNotification::dispatch($course->id, 'WEBINAR_NEW', "Новый вебинар: {$webinar->title}", "Начало: {$when}", "/webinars/{$webinar->id}", $user->id);

        return response()->json(WebinarPayload::summary($webinar->refresh()));
    }

    public function live(WebinarUpdateRequest $request, string $id): JsonResponse
    {
        $webinar = $request->webinar();
        $webinar->forceFill(['is_live' => $request->isLive()])->save();

        return response()->json(WebinarPayload::summary($webinar->refresh()));
    }

    public function token(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id);
        if ($denied) {
            return $denied;
        }
        /** @var User $user */
        $user = $request->user();
        $privileged = $user->can('manage', $webinar);

        // Токен выдаётся только своему Jitsi с проверкой токенов; пустая строка сообщает фронтенду, что jwt не нужен.
        $jwt = config('skillup.jitsi.token')
            ? $this->jitsi->generate(['id' => $user->id, 'name' => $user->full_name, 'email' => $user->email], $webinar->room_name, $privileged)
            : '';

        return response()->json(WebinarPayload::token($webinar, $jwt, $privileged));
    }

    public function show(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id, ['course:id,title', 'teacher:id,full_name']);
        if ($denied) {
            return $denied;
        }
        $active = WebinarAttendance::query()
            ->where('webinar_id', $id)
            ->whereNull('left_at')
            ->where('last_seen_at', '>=', now('UTC')->subSeconds(AttendanceService::ACTIVE_WINDOW_SEC))
            ->count();

        /** @var User $user */
        $user = $request->user();

        return response()->json(WebinarPayload::detail($webinar, $active, $user->can('manage', $webinar)));
    }

    // ------------------------------------------------------------------ посещаемость

    /** Heartbeat при входе и во время вебинара: учитывает время не больше 120 с за шаг. */
    public function attendance(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id);
        if ($denied) {
            return $denied;
        }
        /** @var User $user */
        $user = $request->user();
        $res = $this->attendanceService->recordHeartbeat($webinar, $user, $user->can('manage', $webinar));

        if ($res['isFull']) {
            return response()->json(['error' => 'Вебинар заполнен (лимит '.AttendanceService::MAX_ATTENDEES.' зрителей)'], 409);
        }

        return response()->json(['attendanceId' => $res['attendanceId'], 'durationSec' => $res['durationSec']], $res['status']);
    }

    public function leave(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id);
        if ($denied) {
            return $denied;
        }

        return response()->json($this->attendanceService->recordLeave($webinar, $request->user()));
    }

    public function report(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->loadManaged($request, $id, 'Отчёт доступен только ведущему вебинара');
        if ($denied) {
            return $denied;
        }

        $rows = WebinarAttendance::query()
            ->where('webinar_id', $id)
            ->with('user:id,full_name,email,role')
            ->orderByDesc('duration_sec')
            ->orderBy('joined_at')
            ->limit(1000)
            ->get();
        $invited = Enrollment::query()->where('course_id', $webinar->course_id)->count();

        return response()->json(WebinarPayload::report($webinar, $rows, $invited));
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
        $number = $request->json()->has('optionIndex') ? Input::jsNumber($request->json('optionIndex')) : NAN;
        if (is_nan($number) || floor($number) != $number || $number < 0 || $number >= count(self::POLL_OPTIONS)) {
            return response()->json(['error' => 'Некорректный вариант ответа'], 400);
        }
        $userId = $request->user()->id;
        DB::table('webinar_poll_votes')->upsert(
            [['id' => (string) Uuid7::make(), 'webinar_id' => $id, 'user_id' => $userId, 'option_index' => (int) $number, 'created_at' => Carbon::now('UTC')->format('Y-m-d H:i:s.v')]],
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

        return response()->json(WebinarPayload::messages($rows));
    }

    // ------------------------------------------------------------------ запись

    public function uploadRecording(Request $request, string $id): JsonResponse
    {
        $file = $request->file('file');
        if ($file === null || is_array($file)) {
            return response()->json(['error' => 'Файл записи не загружен'], 400);
        }
        [$webinar, $denied] = $this->loadManaged($request, $id, 'Загружать запись может только ведущий вебинара');
        if ($denied) {
            return $denied;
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
        // Содержимое, а не только расширение: текстовый файл с именем «a.mp4» записью не является.
        $formats = VideoPipeline::containerFormats($file->getRealPath());
        if ($formats !== null && ($formats === [] || array_diff($formats, VideoPipeline::RECORDING_FORMATS) !== [])) {
            return response()->json(['error' => 'Файл не распознан как видео или аудио'], 400);
        }

        $key = "recordings/{$webinar->id}.{$ext}";
        // Под блокировкой вебинара: параллельные загрузки не оставляют файлов-сирот.
        DB::transaction(function () use ($webinar, $file, $ext, $key): void {
            Webinar::query()->whereKey($webinar->id)->lockForUpdate()->first();
            FileStorage::disk()->putFileAs('recordings', $file, "{$webinar->id}.{$ext}");
            $webinar->forceFill(['recording_s3_key' => $key])->save();
            self::purgeRecordings($webinar->id, $key);
        });

        return response()->json(['ok' => true, 'recordingUrl' => FileLinks::sign(FileStorage::url($key)), 'key' => $key]);
    }

    public function deleteRecording(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->loadManaged($request, $id, 'Удалять запись может только ведущий вебинара');
        if ($denied) {
            return $denied;
        }
        DB::transaction(function () use ($webinar): void {
            Webinar::query()->whereKey($webinar->id)->lockForUpdate()->first();
            $webinar->forceFill(['recording_s3_key' => null])->save();
            self::purgeRecordings($webinar->id);
        });

        return response()->json(['ok' => true]);
    }

    public function recording(Request $request, string $id): JsonResponse
    {
        [$webinar, $denied] = $this->load($request, $id);

        return $denied ?? response()->json(['recordingUrl' => WebinarPayload::recordingUrl($webinar)]);
    }

    // ------------------------------------------------------------------ общее

    private static function syncRequestScope(): void
    {
        $reqId = self::currentRequestId();
        if (self::$cacheRequestId !== $reqId) {
            self::$courseTeacherCache = [];
            self::$cacheRequestId = $reqId;
        }
    }

    private static function currentRequestId(): ?int
    {
        if (function_exists('app')) {
            try {
                $app = app();
                if ($app !== null && $app->bound('request')) {
                    $req = $app->make('request');

                    return is_object($req) ? spl_object_id($req) : null;
                }
            } catch (\Throwable $e) {
                return null;
            }
        }

        return null;
    }

    /** Удаляет файлы записи вебинара (recordings/<id>.*), кроме $except. */
    private static function purgeRecordings(string $webinarId, ?string $except = null): void
    {
        foreach (FileStorage::disk()->files('recordings') as $path) {
            if (strncmp(basename($path), $webinarId.'.', strlen($webinarId.'.')) === 0 && $path !== $except) {
                FileStorage::disk()->delete($path);
            }
        }
    }

    /** Ведущий вебинара, владелец его курса или администратор (используется WebinarPolicy с кэшем в рамках запроса). */
    public static function privileged(Webinar $w, User $user): bool
    {
        if ($user->role === Role::ADMIN || $w->teacher_id === $user->id) {
            return true;
        }

        if ($w->course_id === null) {
            return false;
        }

        self::syncRequestScope();

        if (! array_key_exists($w->course_id, self::$courseTeacherCache)) {
            self::$courseTeacherCache[$w->course_id] = $w->relationLoaded('course') && $w->course
                ? $w->course->teacher_id
                : DB::table('courses')->where('id', $w->course_id)->value('teacher_id');
        }

        return self::$courseTeacherCache[$w->course_id] === $user->id;
    }

    /** Сброс кэша преподавателей курсов (для тестов и длинных процессов). */
    public static function flushCache(): void
    {
        self::$courseTeacherCache = [];
        self::$cacheRequestId = null;
    }

    /**
     * Вебинар и доступ к нему через WebinarPolicy::attend. [вебинар, ответ-отказ|null].
     *
     * @return array{0: ?Webinar, 1: ?JsonResponse}
     */
    private function load(Request $request, string $id, array $with = []): array
    {
        $webinar = Webinar::query()->with($with)->find($id);
        if ($webinar === null) {
            return [null, response()->json(['error' => 'Вебинар не найден'], 404)];
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('attend', $webinar)) {
            return [null, response()->json(['error' => 'Нет доступа к вебинару'], 403)];
        }

        return [$webinar, null];
    }

    /**
     * Вебинар и проверка прав управления через WebinarPolicy::manage. [вебинар, ответ-отказ|null].
     *
     * @return array{0: ?Webinar, 1: ?JsonResponse}
     */
    private function loadManaged(Request $request, string $id, string $deniedMessage): array
    {
        $webinar = Webinar::query()->find($id);
        if ($webinar === null) {
            return [null, response()->json(['error' => 'Вебинар не найден'], 404)];
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('manage', $webinar)) {
            return [null, response()->json(['error' => $deniedMessage], 403)];
        }

        return [$webinar, null];
    }

    /** @return array{options: list<string>, counts: list<int>, total: int, percentages: list<int>, myVote: ?int} */
    private function pollResult(string $webinarId, string $userId): array
    {
        $counts = array_fill(0, count(self::POLL_OPTIONS), 0);
        $rows = DB::table('webinar_poll_votes')->where('webinar_id', $webinarId)
            ->selectRaw('option_index, COUNT(*) as cnt')->groupBy('option_index')->pluck('cnt', 'option_index');
        foreach ($rows as $idx => $cnt) {
            if (isset($counts[$idx])) {
                $counts[$idx] = (int) $cnt;
            }
        }
        $total = array_sum($counts);
        $myVote = DB::table('webinar_poll_votes')->where('webinar_id', $webinarId)->where('user_id', $userId)->value('option_index');

        return [
            'options' => self::POLL_OPTIONS,
            'counts' => $counts,
            'total' => $total,
            'percentages' => array_map(fn ($c) => $total ? (int) round($c / $total * 100) : 0, $counts),
            'myVote' => $myVote === null ? null : (int) $myVote,
        ];
    }
}
