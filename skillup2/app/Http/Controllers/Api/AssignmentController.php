<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AssignmentGradeRequest;
use App\Http\Requests\AssignmentStoreRequest;
use App\Http\Resources\AssignmentPayload;
use App\Jobs\SendCourseNotification;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Services\AssignmentAutoGrader;
use App\Services\FileStorage;
use App\Services\Notifications;
use App\Support\Camel;
use App\Support\Input;
use App\Support\Sql;
use App\Support\Text;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Задания и сдачи (backend/src/routes/assignments.ts, спецификация: docs/inventory/routes-rest.md).
 * Авторизация централизована в LessonPolicy, CoursePolicy и AssignmentPolicy; валидация — в FormRequest;
 * сериализация — в AssignmentPayload.
 */
class AssignmentController extends Controller
{
    /**
     * @readonly
     */
    private Notifications $notifications;

    private AssignmentAutoGrader $autoGrader;

    private const MAX_FILE = 128 * 1024 * 1024;

    public function __construct(Notifications $notifications, AssignmentAutoGrader $autoGrader)
    {
        $this->notifications = $notifications;
        $this->autoGrader = $autoGrader;
    }

    public function forLesson(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('view', $lesson)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы увидеть задания'], 403);
        }

        $items = Assignment::query()->where('lesson_id', $id)->withCount('submissions')
            ->orderBy('created_at')->orderBy('id')->get();

        return response()->json($items->map(fn (Assignment $a) => self::withCount($a))->all());
    }

    public function store(AssignmentStoreRequest $request, string $id): JsonResponse
    {
        $lesson = $request->resolvedLesson();
        $assignment = $lesson->assignments()->create([
            'title' => $request->cleanTitle(),
            'description' => $request->cleanDescription(),
            'max_score' => $request->parsedMaxScore(),
            'due_date' => $request->parsedDueDate(),
            'auto_check_keywords' => $request->parsedAutoCheckKeywords(),
            'auto_check_min_length' => $request->parsedAutoCheckMinLength(),
        ]);

        if ($lesson->module !== null) {
            SendCourseNotification::dispatch(
                $lesson->module->course_id,
                'ASSIGNMENT_NEW',
                "Новое задание: {$assignment->title}",
                $lesson->title,
                "/lessons/{$lesson->id}",
            );
        }

        return response()->json(Camel::keys($assignment->refresh()->toArray()));
    }

    /** Задания курса со всеми сдачами — страница проверки преподавателя. */
    public function forCourse(Request $request, string $id): JsonResponse
    {
        $course = Course::query()->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('manage', $course)) {
            return response()->json(['error' => 'Сдачи курса видит его владелец или администратор'], 403);
        }

        $items = Assignment::query()
            ->whereHas('lesson.module', fn ($q) => $q->where('course_id', $id))
            ->with([
                'lesson:id,title',
                'submissions' => fn ($q) => $q->orderByDesc('submitted_at')->orderByDesc('id'),
                'submissions.student:id,full_name,email',
            ])
            ->orderBy('created_at')->orderBy('id')->get();

        return response()->json($items->map(fn (Assignment $a) => AssignmentPayload::assignment($a))->all());
    }

    /**
     * @return Response|JsonResponse
     */
    public function mySubmission(Request $request, string $id)
    {
        $submission = AssignmentSubmission::query()
            ->where('assignment_id', $id)
            ->where('student_id', $request->user()->id)
            ->first();

        // Нет сдачи — JSON null со статусом 200 (фронтенд ждёт именно так).
        return $submission === null
            ? response('null', 200, ['Content-Type' => 'application/json'])
            : response()->json(AssignmentPayload::submission($submission));
    }

    public function submit(Request $request, string $id): JsonResponse
    {
        $assignment = Assignment::query()->with('lesson.module')->find($id);
        if ($assignment === null) {
            return response()->json(['error' => 'Задание не найдено'], 404);
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('submit', $assignment)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы сдавать задания'], 403);
        }

        [$content, $file, $errorResponse] = $this->parseSubmitPayload($request);
        if ($errorResponse !== null) {
            return $errorResponse;
        }

        $key = $file !== null ? FileStorage::put($file, 'submissions') : null;

        try {
            [$submission, $oldUrl] = DB::transaction(function () use ($assignment, $user, $content, $key) {
                $row = AssignmentSubmission::query()->where('assignment_id', $assignment->id)->where('student_id', $user->id)->lockForUpdate()->first();
                $old = $row === null ? null : $row->file_url;
                $row ??= (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $user->id]);
                $fileUrl = $key !== null ? FileStorage::url($key) : $old;
                $auto = $this->autoGrader->evaluate($assignment, $content, $fileUrl);
                $row->forceFill([
                    'content' => $content,
                    'status' => $auto !== null ? 'GRADED' : 'SUBMITTED',
                    'score' => $auto !== null ? $auto['score'] : null,
                    'feedback' => $auto !== null ? $auto['feedback'] : null,
                    'auto_graded' => $auto !== null,
                    'graded_at' => $auto !== null ? now('UTC') : null,
                    'submitted_at' => now('UTC'),
                ] + ($key !== null ? ['file_url' => $fileUrl] : []))->save();

                return [$row->refresh(), $key !== null ? $old : null];
            });
        } catch (QueryException $exception) {
            $key !== null && FileStorage::delete($key);
            if (! Sql::isUniqueViolation($exception)) {
                throw $exception;
            }

            return response()->json(['error' => 'Сдача уже обрабатывается, повторите запрос'], 409);
        } catch (Throwable $e) {
            $key !== null && FileStorage::delete($key);
            throw $e;
        }

        if ($oldUrl !== null && ($oldKey = FileStorage::keyFromUrl($oldUrl)) !== null && strncmp($oldKey, 'submissions/', strlen('submissions/')) === 0) {
            FileStorage::delete($oldKey);
        }

        if ($submission->status === 'GRADED') {
            $this->notifications->send(
                $user->id,
                'ASSIGNMENT_GRADED',
                "Задание автопроверено: {$assignment->title}",
                "Оценка: {$submission->score}/{$assignment->max_score}. {$submission->feedback}",
                "/lessons/{$assignment->lesson_id}",
            );
        }

        return response()->json(AssignmentPayload::submission($submission));
    }

    public function grade(AssignmentGradeRequest $request, string $id): JsonResponse
    {
        $submission = $request->submission();
        $assignment = $submission->assignment;
        $score = $request->parsedScore();
        $feedback = $request->cleanFeedback();

        $submission->forceFill([
            'score' => $score,
            'feedback' => $feedback,
            'status' => 'GRADED',
            'auto_graded' => false,
            'graded_at' => now('UTC'),
        ])->save();

        $this->notifications->send(
            $submission->student_id,
            'ASSIGNMENT_GRADED',
            "Задание проверено: {$assignment->title}",
            "Оценка: {$score}/{$assignment->max_score}".($feedback !== null ? ". Отзыв: {$feedback}" : ''),
            "/lessons/{$assignment->lesson_id}",
        );

        return response()->json(AssignmentPayload::submission($submission->refresh()));
    }

    /** Пакетная автопроверка всех непроверенных сдач по курсу. */
    public function autoGradeCourse(Request $request, string $id): JsonResponse
    {
        $course = Course::query()->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('manage', $course)) {
            return response()->json(['error' => 'Автопроверку может запускать только преподаватель курса или администратор'], 403);
        }

        $assignments = Assignment::query()
            ->whereHas('lesson.module', fn ($q) => $q->where('course_id', $id))
            ->with(['submissions' => fn ($q) => $q->where('status', 'SUBMITTED')])
            ->get();

        $gradedCount = 0;
        $updated = [];

        foreach ($assignments as $assignment) {
            foreach ($assignment->submissions as $submission) {
                $auto = $this->autoGrader->evaluate($assignment, $submission->content, $submission->file_url, true);
                if ($auto === null) {
                    continue;
                }
                $submission->forceFill([
                    'score' => $auto['score'],
                    'feedback' => $auto['feedback'],
                    'status' => 'GRADED',
                    'auto_graded' => true,
                    'graded_at' => now('UTC'),
                ])->save();

                $this->notifications->send(
                    $submission->student_id,
                    'ASSIGNMENT_GRADED',
                    "Задание автопроверено: {$assignment->title}",
                    "Оценка: {$auto['score']}/{$assignment->max_score}. {$auto['feedback']}",
                    "/lessons/{$assignment->lesson_id}",
                );

                $gradedCount++;
                $updated[] = AssignmentPayload::submission($submission->refresh());
            }
        }

        return response()->json([
            'gradedCount' => $gradedCount,
            'submissions' => $updated,
        ]);
    }

    /** Мои задания со статусами: курсы, на которые есть запись, и собственная сдача. */
    public function mine(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $items = Assignment::query()
            ->whereHas('lesson.module', fn ($q) => $q->whereIn('course_id', DB::table('enrollments')->where('user_id', $userId)->select('course_id')))
            ->with(['lesson:id,title', 'submissions' => fn ($q) => $q->where('student_id', $userId)])
            ->orderByDesc('created_at')->orderByDesc('id')->get();

        return response()->json($items->map(fn (Assignment $a) => AssignmentPayload::assignment($a))->all());
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $assignment = Assignment::query()->with('lesson.module.course')->find($id);
        if ($assignment === null) {
            return response()->json(['error' => 'Задание не найдено'], 404);
        }
        /** @var User $user */
        $user = $request->user();
        if ($user->cannot('delete', $assignment)) {
            return response()->json(['error' => 'Удалять задания может владелец курса или администратор'], 403);
        }

        $keys = AssignmentSubmission::query()->where('assignment_id', $id)->whereNotNull('file_url')->pluck('file_url')
            ->map(fn ($url) => FileStorage::keyFromUrl($url))->filter(fn ($k) => $k !== null && strncmp($k, 'submissions/', strlen('submissions/')) === 0)->all();
        $assignment->delete(); // сдачи удаляются каскадом базы
        foreach ($keys as $key) {
            FileStorage::delete($key);
        }

        return response()->json(['ok' => true]);
    }

    /**
     * @return array{0: string, 1: ?\Illuminate\Http\UploadedFile, 2: ?JsonResponse}
     */
    private function parseSubmitPayload(Request $request): array
    {
        $content = $request->isJson() ? $request->json('content') : $request->request->get('content');
        if (is_array($content) || is_object($content)) {
            return ['', null, response()->json(['error' => 'Ответ должен быть текстом'], 400)];
        }
        $content = Input::jsTruthy($content) ? (string) $content : '';
        if (mb_strlen($content) > CourseController::MAX_TEXT) {
            return ['', null, response()->json(['error' => 'Ответ слишком длинный'], 400)];
        }
        if (! Text::valid($content)) {
            return ['', null, response()->json(['error' => 'Текст содержит недопустимые символы'], 400)];
        }
        $file = $request->file('file');
        if (is_array($file)) {
            return ['', null, response()->json(['error' => 'Загрузите один файл в поле file'], 400)];
        }
        if (Text::trim($content) === '' && $file === null) {
            return ['', null, response()->json(['error' => 'Добавьте текст ответа или файл'], 400)];
        }
        if ($file !== null && ($error = FileStorage::rejection($file, self::MAX_FILE))) {
            return ['', null, response()->json(['error' => $error], $error === 'Файл слишком большой' ? 413 : 400)];
        }

        return [$content, $file, null];
    }

    /** Задание с числом сдач в форме Prisma: `_count: {submissions: n}`. */
    private static function withCount(Assignment $a): array
    {
        $data = Camel::keys($a->toArray());
        unset($data['submissionsCount']);
        $data['_count'] = ['submissions' => (int) $a->submissions_count];

        return $data;
    }
}
