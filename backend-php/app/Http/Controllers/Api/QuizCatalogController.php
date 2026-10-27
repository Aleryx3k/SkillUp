<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\Quiz;
use App\Models\QuizSubmission;
use App\Services\QuizPublic;
use App\Support\CourseAccess;
use App\Support\Text;
use Collator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * «Тесты» (backend/src/routes/dashboard.ts): каталог, история попыток и тест для прохождения.
 * Само прохождение — POST /v1/quizzes/:id/submit (QuizController).
 */
class QuizCatalogController extends Controller
{
    /**
     * Студент — тесты курсов, на которые записан (со своими попытками); преподаватель — тесты своих курсов,
     * администратор — всех; для них попытки и средний результат считаются по всем студентам, а passed = null.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $staff = in_array($user->role, ['TEACHER', 'ADMIN'], true);

        $quizzes = Quiz::query()
            ->select('quizzes.*')
            ->withCount('questions')
            ->with('lesson.module.course:id,title')
            ->whereHas('lesson.module.course', function ($course) use ($user) {
                switch ($user->role) {
                    case 'ADMIN':
                        $course;
                        break;
                    case 'TEACHER':
                        $course->where('teacher_id', $user->id);
                        break;
                    default:
                        $course->whereIn('id', DB::table('enrollments')->where('user_id', $user->id)->select('course_id'));
                        break;
                }
            })
            ->get();

        // Попытки сворачиваются в БД: одна строка на (тест, студент, сдан/не сдан).
        $stats = [];
        if ($quizzes->isNotEmpty()) {
            $rows = QuizSubmission::query()
                ->whereIn('quiz_id', $quizzes->pluck('id'))
                ->when(! $staff, fn ($q) => $q->where('student_id', $user->id))
                ->groupBy('quiz_id', 'student_id', 'passed')
                ->selectRaw('quiz_id, student_id, passed, COUNT(*) AS n, SUM(score) AS total, MAX(score) AS best, MAX(submitted_at) AS last')
                ->get();
            foreach ($rows as $r) {
                $s = $stats[$r->quiz_id] ?? ['attempts' => 0, 'sum' => 0, 'best' => null, 'last' => null, 'students' => [], 'passed' => false];
                $s['attempts'] += (int) $r->n;
                $s['sum'] += (int) $r->total;
                $s['best'] = $s['best'] === null ? (int) $r->best : max($s['best'], (int) $r->best);
                $s['last'] = $s['last'] === null || $r->getRawOriginal('last') > $s['last'] ? $r->getRawOriginal('last') : $s['last'];
                $s['students'][$r->student_id] = true;
                $s['passed'] = $s['passed'] || (bool) $r->passed;
                $stats[$r->quiz_id] = $s;
            }
        }

        $items = $quizzes->map(function (Quiz $q) use ($stats, $staff) {
            $s = $stats[$q->id] ?? null;
            $lesson = $q->lesson;
            $course = $lesson->module->course;

            return [
                'order' => [$lesson->module->order_num, $lesson->order_num],
                'item' => [
                    'id' => $q->id,
                    'title' => $q->title,
                    'lessonId' => $lesson->id,
                    'lessonTitle' => $lesson->title,
                    'courseId' => $course->id,
                    'courseTitle' => $course->title,
                    'questionCount' => (int) $q->questions_count,
                    'passingScore' => $q->passing_score,
                    'attempts' => $s['attempts'] ?? 0,
                    'bestScore' => $s['best'] ?? null,
                    'passed' => $staff ? null : ($s['passed'] ?? false),
                    'lastAttemptAt' => isset($s['last']) ? ApiDate::format(Carbon::parse($s['last'], 'UTC')) : null,
                    'avgScore' => $s && $s['attempts'] ? (int) round($s['sum'] / $s['attempts']) : null,
                    'students' => count($s['students'] ?? []),
                ],
            ];
        })->all();

        // Курсы по названию (русская сортировка, как localeCompare("ru") в Node), внутри курса — модули и уроки.
        $collator = class_exists(Collator::class) ? new Collator('ru') : null;
        $cmp = fn (string $a, string $b) => $collator ? $collator->compare($a, $b) : strcmp(mb_strtolower($a), mb_strtolower($b));
        usort($items, fn ($a, $b) => $cmp($a['item']['courseTitle'], $b['item']['courseTitle'])
            ?: strcmp($a['item']['courseId'], $b['item']['courseId'])
            ?: $a['order'][0] <=> $b['order'][0]
            ?: $a['order'][1] <=> $b['order'][1]
            ?: $cmp($a['item']['title'], $b['item']['title'])
            ?: strcmp($a['item']['id'], $b['item']['id']));

        return response()->json(array_column($items, 'item'));
    }

    /** История попыток текущего пользователя, новые сверху (?limit=1..200, по умолчанию 50). */
    public function attempts(Request $request): JsonResponse
    {
        $asked = self::parseInt(self::jsString($request->query('limit')));
        $limit = $asked === null ? 50 : min(200, max(1, $asked));

        $rows = QuizSubmission::query()
            ->where('student_id', $request->user()->id)
            ->select('id', 'quiz_id', 'score', 'passed', 'submitted_at') // без тяжёлого answers_payload
            ->with('quiz.lesson.module.course:id,title')
            ->orderByDesc('submitted_at')->orderByDesc('id')
            ->limit($limit)
            ->get();

        return response()->json($rows->map(fn (QuizSubmission $s) => [
            'id' => $s->id,
            'quizId' => $s->quiz->id,
            'quizTitle' => $s->quiz->title,
            'lessonId' => $s->quiz->lesson->id,
            'lessonTitle' => $s->quiz->lesson->title,
            'courseId' => $s->quiz->lesson->module->course->id,
            'courseTitle' => $s->quiz->lesson->module->course->title,
            'passingScore' => $s->quiz->passing_score,
            'score' => $s->score,
            'passed' => (bool) $s->passed,
            'submittedAt' => ApiDate::format($s->submitted_at),
        ])->all());
    }

    /** String(value) из JS: список склеивается запятыми, объект даёт «[object Object]», отсутствие — пустую строку.
     * @param mixed $value */
    private static function jsString($value): string
    {
        if (is_array($value)) {
            $arrayIsListFunction = function (array $array): bool {
                if (function_exists('array_is_list')) {
                    return array_is_list($array);
                }
                if ($array === []) {
                    return true;
                }
                $current_key = 0;
                foreach ($array as $key => $noop) {
                    if ($key !== $current_key) {
                        return false;
                    }
                    ++$current_key;
                }
                return true;
            };
            return $arrayIsListFunction($value) ? implode(',', array_map(fn ($v) => is_array($v) ? self::jsString($v) : (string) $v, $value)) : '[object Object]';
        }

        return (string) $value;
    }

    /** Number.parseInt: целое в начале строки (пробелы JS пропускаются), иначе null. */
    private static function parseInt(string $value): ?int
    {
        $value = Text::trim($value);

        return preg_match('/^[+-]?[0-9]+/', $value, $m) === 1 ? (int) $m[0] : null;
    }

    /** Тест для прохождения: вопросы без верных ответов. Только записанным на курс (для всех ролей). */
    public function show(Request $request, string $id): JsonResponse
    {
        if (preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $id) !== 1) {
            return response()->json(['error' => 'Тест не найден'], 404);
        }
        $quiz = Quiz::query()
            ->with(['questions' => fn ($q) => $q->orderBy('order_num')->orderBy('id'), 'lesson.module.course:id,title'])
            ->find($id);
        if ($quiz === null) {
            return response()->json(['error' => 'Тест не найден'], 404);
        }
        $course = $quiz->lesson->module->course;
        if (! CourseAccess::isEnrolled($request->user(), $course->id)) {
            return response()->json(['error' => 'Тест доступен только записанным на курс'], 403);
        }

        return response()->json([
            'id' => $quiz->id,
            'title' => $quiz->title,
            'passingScore' => $quiz->passing_score,
            'lessonId' => $quiz->lesson->id,
            'lessonTitle' => $quiz->lesson->title,
            'courseId' => $course->id,
            'courseTitle' => $course->title,
            'questions' => $quiz->questions->map(fn ($q) => [
                'id' => $q->id,
                'type' => $q->type,
                'prompt' => $q->prompt,
                'points' => $q->points,
                'payload' => QuizPublic::sanitizePayload($q->id, $q->payload ?? []),
            ])->all(),
        ]);
    }
}
