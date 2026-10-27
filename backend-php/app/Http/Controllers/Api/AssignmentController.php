<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AssignmentPayload;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Course;
use App\Models\Lesson;
use App\Services\FileStorage;
use App\Jobs\SendCourseNotification;
use App\Services\Notifications;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Input;
use App\Support\Text;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Задания и сдачи (backend/src/routes/assignments.ts, спецификация: docs/inventory/routes-rest.md).
 * Отличия от Node (docs/PHP_DESIGN.md, D2): создавать, проверять и удалять задания может владелец курса или
 * администратор (R5), список заданий курса с email студентов видит только он (R6); список заданий читают записанные,
 * владелец и администратор, а сдают задания только записанные (R7); несуществующие сущности — 404; нецелые баллы и неверные даты — 400;
 * ссылка на файл сдачи подписанная; при пересдаче прежний файл удаляется.
 */
class AssignmentController extends Controller
{
    /**
     * @readonly
     */
    private Notifications $notifications;
    private const MAX_SCORE = 1000000;
    private const MAX_FILE = 128 * 1024 * 1024;

    public function __construct(Notifications $notifications)
    {
        $this->notifications = $notifications;
    }

    public function forLesson(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        if (! self::canRead($request, $lesson)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы увидеть задания'], 403);
        }

        $items = Assignment::query()->where('lesson_id', $id)->withCount('submissions')
            ->orderBy('created_at')->orderBy('id')->get();

        return response()->json($items->map(fn (Assignment $a) => self::withCount($a))->all());
    }

    public function store(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $lesson->module->course)) {
            return response()->json(['error' => 'Добавлять задания может владелец курса или администратор'], 403);
        }

        $title = $request->input('title');
        if (! is_string($title) || Text::trim($title) === '') {
            return response()->json(['error' => 'Укажите название задания'], 400);
        }
        $title = Text::trim($title);
        if (mb_strlen($title) > 255) {
            return response()->json(['error' => 'Название задания — не длиннее 255 символов'], 400);
        }

        $description = $request->input('description');
        if (is_array($description)) {
            return response()->json(['error' => 'Описание должно быть текстом'], 400);
        }
        $description = Input::jsTruthy($description) ? (string) $description : null;
        if ($description !== null && mb_strlen($description) > CourseController::MAX_TEXT) {
            return response()->json(['error' => 'Описание слишком длинное'], 400);
        }
        if (! Text::valid($title, (string) $description)) {
            return response()->json(['error' => 'Текст содержит недопустимые символы'], 400);
        }

        // Number(maxScore) > 0 ? Number(maxScore) : 100; в Node нецелое число ломало запрос, здесь — 400.
        $number = Input::jsNumber($request->input('maxScore'));
        $maxScore = is_nan($number) || $number <= 0 ? 100 : $number;
        if (floor($maxScore) != $maxScore || $maxScore > self::MAX_SCORE) {
            return response()->json(['error' => 'Максимальный балл — целое число не больше '.self::MAX_SCORE], 400);
        }

        $dueDate = $request->input('dueDate');
        if (Input::jsTruthy($dueDate)) {
            $dueDate = Input::isoDate($dueDate);
            if ($dueDate === null) {
                return response()->json(['error' => 'Некорректный срок сдачи: нужна дата в формате ISO 8601, например 2026-12-01T10:00:00Z'], 400);
            }
        } else {
            $dueDate = null;
        }

        $assignment = $lesson->assignments()->create([
            'title' => $title, 'description' => $description, 'max_score' => (int) $maxScore, 'due_date' => $dueDate,
        ]);

        SendCourseNotification::dispatch($lesson->module->course_id, 'ASSIGNMENT_NEW', "Новое задание: {$assignment->title}", $lesson->title, "/lessons/{$lesson->id}");

        return response()->json(Camel::keys($assignment->refresh()->toArray()));
    }

    /** Задания курса со всеми сдачами — страница проверки преподавателя. */
    public function forCourse(Request $request, string $id): JsonResponse
    {
        $course = Course::query()->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $course)) {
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
     * @return \Illuminate\Http\Response|\Illuminate\Http\JsonResponse
     */
    public function mySubmission(Request $request, string $id)
    {
        $submission = AssignmentSubmission::query()->where('assignment_id', $id)->where('student_id', $request->user()->id)->first();

        // Нет сдачи — JSON null со статусом 200 (фронтенд ждёт именно так).
        return $submission === null ? response('null', 200, ['Content-Type' => 'application/json']) : response()->json(AssignmentPayload::submission($submission));
    }

    public function submit(Request $request, string $id): JsonResponse
    {
        $assignment = Assignment::query()->with('lesson.module')->find($id);
        if ($assignment === null) {
            return response()->json(['error' => 'Задание не найдено'], 404);
        }
        $user = $request->user();
        if (! CourseAccess::isEnrolled($user, $assignment->lesson->module->course_id)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы сдавать задания'], 403);
        }

        // Поля читаются из тела (multipart или JSON), строка запроса игнорируется.
        $content = $request->isJson() ? $request->json('content') : $request->request->get('content');
        if (is_array($content) || is_object($content)) {
            return response()->json(['error' => 'Ответ должен быть текстом'], 400);
        }
        $content = Input::jsTruthy($content) ? (string) $content : '';
        if (mb_strlen($content) > CourseController::MAX_TEXT) {
            return response()->json(['error' => 'Ответ слишком длинный'], 400);
        }
        if (! Text::valid($content)) {
            return response()->json(['error' => 'Текст содержит недопустимые символы'], 400);
        }
        $file = $request->file('file');
        if (is_array($file)) {
            return response()->json(['error' => 'Загрузите один файл в поле file'], 400);
        }
        if (Text::trim($content) === '' && $file === null) {
            return response()->json(['error' => 'Добавьте текст ответа или файл'], 400);
        }

        $key = null;
        if ($file !== null) {
            if ($error = FileStorage::rejection($file, self::MAX_FILE)) {
                return response()->json(['error' => $error], $error === 'Файл слишком большой' ? 413 : 400);
            }
            $key = FileStorage::put($file, 'submissions');
        }

        try {
            [$submission, $oldUrl] = DB::transaction(function () use ($assignment, $user, $content, $key) {
                $row = AssignmentSubmission::query()->where('assignment_id', $assignment->id)->where('student_id', $user->id)->lockForUpdate()->first();
                $old = ($nullsafeVariable1 = $row) ? $nullsafeVariable1->file_url : null;
                $row ??= (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $user->id]);
                $row->forceFill([
                    'content' => $content,
                    'status' => 'SUBMITTED',
                    'score' => null,
                    'feedback' => null,
                    'graded_at' => null,
                    'submitted_at' => now('UTC'),
                ] + ($key !== null ? ['file_url' => FileStorage::url($key)] : []))->save();

                return [$row->refresh(), $key !== null ? $old : null];
            });
        } catch (UniqueConstraintViolationException $exception) {
            // Две одновременные первые сдачи одного студента: файл второй не нужен.
            $key !== null && FileStorage::delete($key);

            return response()->json(['error' => 'Сдача уже обрабатывается, повторите запрос'], 409);
        } catch (Throwable $e) {
            $key !== null && FileStorage::delete($key);
            throw $e;
        }

        // Заменённый файл больше никому не нужен (в Node он оставался сиротой).
        if ($oldUrl !== null && ($oldKey = FileStorage::keyFromUrl($oldUrl)) !== null && strncmp($oldKey, 'submissions/', strlen('submissions/')) === 0) {
            FileStorage::delete($oldKey);
        }

        return response()->json(AssignmentPayload::submission($submission));
    }

    public function grade(Request $request, string $id): JsonResponse
    {
        $submission = AssignmentSubmission::query()->with('assignment.lesson.module.course')->find($id);
        if ($submission === null) {
            return response()->json(['error' => 'Сдача не найдена'], 404);
        }
        $assignment = $submission->assignment;
        if (! CourseAccess::canManage($request->user(), $assignment->lesson->module->course)) {
            return response()->json(['error' => 'Проверять сдачи может владелец курса или администратор'], 403);
        }

        $feedback = $request->input('feedback');
        if (is_array($feedback)) {
            return response()->json(['error' => 'Отзыв должен быть текстом'], 400);
        }
        $feedback = Input::jsTruthy($feedback) ? (string) $feedback : null;
        if ($feedback !== null && mb_strlen($feedback) > CourseController::MAX_TEXT) {
            return response()->json(['error' => 'Отзыв слишком длинный'], 400);
        }
        if ($feedback !== null && ! Text::valid($feedback)) {
            return response()->json(['error' => 'Текст содержит недопустимые символы'], 400);
        }

        // Math.max(0, Math.min(Number(score) || 0, maxScore)); в Node нецелая оценка ломала запрос, здесь округляется.
        $number = Input::jsNumber($request->input('score'));
        $score = (int) round(max(0, min(is_nan($number) ? 0 : $number, $assignment->max_score)));

        $submission->forceFill(['score' => $score, 'feedback' => $feedback, 'status' => 'GRADED', 'graded_at' => now('UTC')])->save();

        $this->notifications->send(
            $submission->student_id,
            'ASSIGNMENT_GRADED',
            "Задание проверено: {$assignment->title}",
            "Оценка: {$score}/{$assignment->max_score}".($feedback !== null ? ". Отзыв: {$feedback}" : ''),
            "/lessons/{$assignment->lesson_id}",
        );

        return response()->json(AssignmentPayload::submission($submission->refresh()));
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
        if (! CourseAccess::canManage($request->user(), $assignment->lesson->module->course)) {
            return response()->json(['error' => 'Удалять задания может владелец курса или администратор'], 403);
        }

        $keys = AssignmentSubmission::query()->where('assignment_id', $id)->whereNotNull('file_url')->pluck('file_url')
            ->map(fn ($url) => FileStorage::keyFromUrl($url))->filter(fn ($k) => $k !== null && strncmp($k, 'submissions/', strlen('submissions/')) === 0)->all();
        $assignment->delete(); // сдачи удаляются каскадом базы
        // Файлы — после того как строки удалены: при сбое удаления строк ничего не потеряно.
        foreach ($keys as $key) {
            FileStorage::delete($key);
        }

        return response()->json(['ok' => true]);
    }

    /** Читать задания урока: записанный студент, владелец курса и администратор (R7). */
    private static function canRead(Request $request, Lesson $lesson): bool
    {
        $course = $lesson->module->course;

        return CourseAccess::canManage($request->user(), $course) || CourseAccess::isEnrolled($request->user(), $course->id);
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
