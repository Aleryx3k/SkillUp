<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Webinar;
use App\Services\Xp;
use App\Support\CourseAccess;
use App\Support\Input;
use App\Support\OptionalPagination;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * «Мой кабинет» (backend/src/routes/dashboard.ts): сводка, курсы с прогрессом, заметки к урокам, настройки.
 * Отличия от Node (docs/PHP_DESIGN.md): нет «молчаливых» подмен — null не превращается в строку «null» (Node сохранял
 * ник и город «null»), заметка к несуществующему уроку — 404, не строки в качестве значений — 400;
 * длина обрезается в тех же единицах (UTF-16), что у String.slice в JS.
 */
class DashboardController extends Controller
{
    /**
     * @readonly
     */
    private Xp $xp;
    private const THEMES = ['auto', 'light', 'dark'];
    private const DEFAULT_WIDGETS = ['wx' => 1, 'st' => 1, 'top' => 1, 'ev' => 1];
    private const NOTE_MAX = 5000;

    public function __construct(Xp $xp)
    {
        $this->xp = $xp;
    }

    public function dashboard(Request $request): JsonResponse
    {
        $user = $request->user();
        $courses = $this->coursesWithProgress($user->id);
        $rating = $this->xp->summary($user->id);

        $upcoming = Webinar::query()
            ->where('start_time', '>=', now('UTC'))
            ->where(fn ($q) => $q->where('teacher_id', $user->id)->orWhereIn('course_id', DB::table('enrollments')->where('user_id', $user->id)->select('course_id')))
            ->orderBy('start_time')->orderBy('id')->first(['id', 'title', 'start_time']);

        return response()->json([
            'courses' => $courses,
            'rating' => $rating,
            'upcomingWebinar' => $upcoming ? ['id' => $upcoming->id, 'title' => $upcoming->title, 'startAt' => ApiDate::format($upcoming->start_time)] : null,
            'stats' => [
                'coursesInProgress' => count(array_filter($courses, fn ($c) => $c['progress'] < 100)),
                'avgProgress' => $courses ? (int) round(array_sum(array_column($courses, 'progress')) / count($courses)) : 0,
                'xp' => $rating['xp']['total'],
            ],
        ]);
    }

    public function courses(Request $request): JsonResponse
    {
        $pagination = OptionalPagination::parse($request);
        if ($pagination !== null) {
            return response()->json($this->paginatedCoursesWithProgress($request->user()->id, $pagination['page'], $pagination['perPage']));
        }

        return response()->json($this->coursesWithProgress($request->user()->id));
    }

    public function note(Request $request, string $id): JsonResponse
    {
        $content = DB::table('lesson_notes')->where('lesson_id', $id)->where('user_id', $request->user()->id)->value('content');

        return response()->json(['content' => $content ?? '']);
    }

    public function saveNote(Request $request, string $id): JsonResponse
    {
        // Заметка — к уроку, который пользователь может открыть; для остальных ответ тот же, что для несуществующего.
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null || ! CourseAccess::canAccess($request->user(), $lesson->module->course)) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        $raw = $request->json('content');
        if (is_array($raw)) {
            return response()->json(['error' => 'Заметка должна быть текстом'], 400);
        }
        $content = is_bool($raw) ? ($raw ? 'true' : 'false') : (string) ($raw ?? '');
        if (! Text::valid($content)) {
            return response()->json(['error' => 'Текст содержит недопустимые символы'], 400);
        }
        $content = Text::sliceUtf16($content, self::NOTE_MAX);
        $now = Carbon::now('UTC');

        DB::table('lesson_notes')->upsert(
            [['id' => (string) \App\Support\Uuid7::make(), 'lesson_id' => $id, 'user_id' => $request->user()->id, 'content' => $content, 'updated_at' => $now->format('Y-m-d H:i:s.v')]],
            ['lesson_id', 'user_id'],
            ['content', 'updated_at'],
        );

        return response()->json(['content' => $content, 'updatedAt' => ApiDate::format($now)]);
    }

    public function preferences(Request $request): JsonResponse
    {
        return response()->json(self::preferencesOf($request->user()));
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $user = $request->user();
        $body = $request->json()->all();
        $data = [];

        if (array_key_exists('nick', $body)) {
            $nick = self::scalarText($body['nick'], '');
            if ($nick === false) {
                return response()->json(['error' => 'Ник должен быть текстом'], 400);
            }
            $nick = Text::sliceUtf16(Text::trim($nick), 20);
            $data['nick'] = $nick === '' ? null : $nick; // строка "0" — обычный ник, как в JS
        }
        if (array_key_exists('theme', $body)) {
            $data['theme'] = is_string($body['theme']) && in_array($body['theme'], self::THEMES, true) ? $body['theme'] : 'auto';
        }
        if (array_key_exists('city', $body)) {
            $city = self::scalarText($body['city'], '');
            if ($city === false) {
                return response()->json(['error' => 'Город должен быть текстом'], 400);
            }
            $city = Text::sliceUtf16($city, 60);
            $data['city'] = $city === '' ? 'Москва' : $city;
        }
        if (array_key_exists('widgets', $body) && is_array($body['widgets'])) {
            // Остаются только известные виджеты, значения приводятся к 0/1 (как в Node, где отсутствующий ключ даёт 0).
            $clean = [];
            foreach (array_keys(self::DEFAULT_WIDGETS) as $key) {
                $clean[$key] = Input::jsTruthy($body['widgets'][$key] ?? null) ? 1 : 0;
            }
            $data['widgets'] = $clean;
        }
        foreach (['nick', 'city'] as $field) {
            if (isset($data[$field]) && ! Text::valid($data[$field])) {
                return response()->json(['error' => 'Текст содержит недопустимые символы'], 400);
            }
        }

        if ($data !== []) {
            $user->forceFill($data)->save();
        }

        return response()->json(self::preferencesOf($user->refresh()));
    }

    private static function preferencesOf($user): array
    {
        return [
            'nick' => $user->nick ?? '',
            'theme' => $user->theme ?? 'auto',
            'city' => $user->city ?? 'Москва',
            'widgets' => $user->widgets ?? self::DEFAULT_WIDGETS,
        ];
    }

    /** String(value) для строк, чисел и булевых; null — по умолчанию; всё остальное (массив, объект) — false.
     * @return string|false
     * @param mixed $value */
    private static function scalarText($value, string $default)
    {
        switch (true) {
            case $value === null:
                return $default;
            case is_bool($value):
                return $value ? 'true' : 'false';
            case is_scalar($value):
                return (string) $value;
            default:
                return false;
        }
    }

    /** Все курсы (новые первыми) с прогрессом пользователя; уроки плоским списком в порядке модулей. */
    private function coursesWithProgress(string $userId): array
    {
        $courses = $this->coursesWithProgressQuery()->limit(500)->get();

        return $this->mapCoursesWithProgress($courses, $userId);
    }

    /**
     * Постраничный список курсов с прогрессом пользователя (?page=&per_page=).
     *
     * @return array{data: array<int, mixed>, meta: array{page: int, perPage: int, total: int, lastPage: int}}
     */
    private function paginatedCoursesWithProgress(string $userId, int $page, int $perPage): array
    {
        $query = $this->coursesWithProgressQuery();
        $total = (clone $query)->toBase()->getCountForPagination();
        $courses = $query->forPage($page, $perPage)->get();

        return OptionalPagination::wrap($this->mapCoursesWithProgress($courses, $userId), (int) $total, $page, $perPage);
    }

    private function coursesWithProgressQuery()
    {
        return Course::query()
            ->with([
                'teacher:id,full_name',
                'modules' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
                'modules.lessons' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
            ])
            ->orderByDesc('created_at')->orderByDesc('id');
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Course>  $courses
     * @return array<int, array<string, mixed>>
     */
    private function mapCoursesWithProgress($courses, string $userId): array
    {
        $enrolled = array_flip(DB::table('enrollments')->where('user_id', $userId)->pluck('course_id')->all());
        $done = array_flip(DB::table('lesson_progress')->where('user_id', $userId)->where('completed', true)->pluck('lesson_id')->all());

        return $courses->map(function (Course $c) use ($enrolled, $done) {
            $lessons = $c->modules->flatMap(fn ($m) => $m->lessons->map(fn ($l) => [
                'id' => $l->id,
                'title' => $l->title,
                'durationLabel' => $l->duration_label,
                'orderNum' => $l->order_num,
                'completed' => isset($done[$l->id]),
            ]))->values()->all();
            $completed = count(array_filter($lessons, fn ($l) => $l['completed']));

            return [
                'id' => $c->id,
                'title' => $c->title,
                'teacher' => $c->teacher->full_name,
                'track' => $c->track,
                'lessonsCount' => count($lessons),
                'progress' => $lessons ? (int) round($completed / count($lessons) * 100) : 0,
                'enrolled' => isset($enrolled[$c->id]),
                'lessons' => $lessons,
            ];
        })->all();
    }
}
