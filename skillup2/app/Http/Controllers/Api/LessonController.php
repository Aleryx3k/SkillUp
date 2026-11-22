<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Module;
use App\Services\Activity;
use App\Services\Audit;
use App\Services\QuizPublic;
use App\Services\Xp;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Input;
use App\Support\Text;
use App\Support\VideoLinks;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Уроки и прогресс (api.ts: POST /modules/:id/lessons, GET /lessons/:id, POST /lessons/:id/complete).
 * Отличия от Node (D2): урок читает и проходит записанный студент, владелец курса и администратор (R7:
 * без записи не будет ни прогресса, ни XP); добавляет урок владелец курса или администратор (R5);
 * пересчёт прогресса идёт в транзакции с блокировкой записи, поэтому «Завершён курс» пишется один раз.
 */
class LessonController extends Controller
{
    /**
     * @readonly
     */
    private Audit $audit;
    /**
     * @readonly
     */
    private Activity $activity;
    public function __construct(Audit $audit, Activity $activity)
    {
        $this->audit = $audit;
        $this->activity = $activity;
    }

    public function store(Request $request, string $id): JsonResponse
    {
        $module = Module::query()->with('course')->find($id);
        if ($module === null) {
            return response()->json(['error' => 'Модуль не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $module->course)) {
            return response()->json(['error' => 'Добавлять уроки может владелец курса или администратор'], 403);
        }

        $title = $request->input('title');
        $content = $request->input('content');
        $orderNum = Input::orderNum($request->input('orderNum'));
        if (! is_string($title) || Text::trim($title) === '' || mb_strlen($title) > 255) {
            return response()->json(['error' => 'Укажите название урока (до 255 символов)'], 400);
        }
        if ($content !== null && (! is_string($content) || mb_strlen($content) > CourseController::MAX_TEXT)) {
            return response()->json(['error' => 'Содержимое урока должно быть строкой до '.CourseController::MAX_TEXT.' символов'], 400);
        }
        if (! Text::valid($title, (string) $content)) {
            return response()->json(['error' => 'Текст содержит недопустимые символы'], 400);
        }
        if ($orderNum === null) {
            return response()->json(['error' => 'Порядковый номер должен быть целым числом'], 400);
        }

        $lesson = $module->lessons()->create(['title' => $title, 'content' => $content, 'order_num' => $orderNum]);

        return response()->json(Camel::keys($lesson->refresh()->toArray()));
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()
            ->with([
                'module.course',
                'quizzes' => fn ($q) => $q->orderBy('id'),
                'quizzes.questions' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
            ])
            ->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        $course = $lesson->module->course;
        if (! CourseAccess::canAccess($request->user(), $course)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы открыть урок'], 403);
        }

        $data = VideoLinks::present(Camel::keys($lesson->toArray()), CourseAccess::canManage($request->user(), $course));
        // Вопросы — без правильных ответов и без служебного порядкового номера (его нет в API Node).
        $data['quizzes'] = $lesson->quizzes->map(function ($quiz) {
            $q = Camel::keys($quiz->toArray());
            $q['questions'] = $quiz->questions->map(fn ($question) => [
                'id' => $question->id,
                'quizId' => $question->quiz_id,
                'type' => $question->type,
                'prompt' => $question->prompt,
                'points' => $question->points,
                'payload' => QuizPublic::sanitizePayload($question->id, $question->payload ?? []),
            ])->all();

            return $q;
        })->all();

        return response()->json($data);
    }

    public function complete(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        $courseId = $lesson->module->course_id;
        $courseTitle = $lesson->module->course->title;

        $result = DB::transaction(function () use ($user, $lesson, $courseId): ?array {
            // Блокировка записи на курс: два одновременных запроса не пересчитают прогресс друг поверх друга.
            $enrollment = Enrollment::query()->where('user_id', $user->id)->where('course_id', $courseId)->lockForUpdate()->first();
            if ($enrollment === null) {
                return null;
            }

            $alreadyDone = DB::table('lesson_progress')->where('user_id', $user->id)->where('lesson_id', $lesson->id)->where('completed', true)->exists();

            DB::table('lesson_progress')->upsert(
                [['id' => (string) \App\Support\Uuid7::make(), 'user_id' => $user->id, 'lesson_id' => $lesson->id, 'completed' => true, 'updated_at' => now('UTC')->format('Y-m-d H:i:s.v')]],
                ['user_id', 'lesson_id'],
                ['completed', 'updated_at'],
            );

            $lessonIds = Lesson::query()->whereHas('module', fn ($q) => $q->where('course_id', $courseId))->pluck('id');
            $done = DB::table('lesson_progress')->where('user_id', $user->id)->where('completed', true)->whereIn('lesson_id', $lessonIds)->count();
            $progress = $lessonIds->isEmpty() ? 0 : (int) round($done / $lessonIds->count() * 100);

            $wasComplete = (bool) $enrollment->completed;
            $enrollment->forceFill(['progress' => $progress, 'completed' => $progress >= 100])->save();

            return ['alreadyDone' => $alreadyDone, 'courseJustCompleted' => $progress >= 100 && ! $wasComplete];
        });

        if ($result === null) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы проходить уроки'], 403);
        }

        $this->activity->markToday($user->id);
        if ($result['courseJustCompleted']) {
            $this->audit->log($user->id, $user->full_name ?: 'Студент', "Завершён курс «{$courseTitle}»");
        }

        // alreadyDone/rewardXp нужны странице, чтобы показывать «+10 XP» только за первое прохождение (повторная отметка XP не даёт).
        return response()->json(['ok' => true, 'alreadyDone' => $result['alreadyDone'], 'rewardXp' => $result['alreadyDone'] ? 0 : Xp::LESSON]);
    }
}
