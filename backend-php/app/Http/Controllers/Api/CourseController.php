<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use App\Services\Audit;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Input;
use App\Support\Text;
use App\Support\VideoLinks;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Курсы, модули, запись на курс (backend/src/routes/api.ts, спецификация: docs/inventory/routes-core.md).
 * Отличия от Node (docs/PHP_DESIGN.md, D2): модули добавляет владелец курса или администратор (R5);
 * несуществующий курс — 404, а не зависший запрос; пустое название — 400.
 */
class CourseController extends Controller
{
    /**
     * @readonly
     */
    private Audit $audit;
    /** Предел длинных текстов: каталог отдаётся целиком, один огромный курс замедлил бы его для всех. */
    public const MAX_TEXT = 100000;

    public function __construct(Audit $audit)
    {
        $this->audit = $audit;
    }

    /** Каталог: все курсы, новые первыми, с преподавателем, модулями, уроками и числом записей. */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $enrolledIds = array_flip(Enrollment::query()->where('user_id', $user->id)->pluck('course_id')->all());

        $courses = Course::query()
            ->withCount('enrollments')
            ->with([
                'teacher:id,full_name',
                'modules' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
                'modules.lessons' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
            ])
            ->orderByDesc('created_at')->orderByDesc('id')
            ->get();

        return response()->json($courses->map(function (Course $c) use ($user, $enrolledIds) {
            $data = self::withCount($c);

            return self::canSeeContent($user, $c, $enrolledIds) ? VideoLinks::presentCourse($data, CourseAccess::canManage($user, $c)) : self::hideContent($data);
        })->all());
    }

    /** Содержимое курса (R7): записанный студент, владелец и администратор. */
    private static function canSeeContent(User $user, Course $course, array $enrolledIds): bool
    {
        return CourseAccess::canManage($user, $course) || isset($enrolledIds[$course->id]);
    }

    /**
     * Для остальных каталог показывает только структуру: без текста уроков и ссылок на видео
     * (иначе закрытый `GET /lessons/:id` обходился бы через курс), без комнат и записей вебинаров
     * и без email преподавателя.
     */
    private static function hideContent(array $course): array
    {
        $open = ['id', 'moduleId', 'title', 'orderNum', 'durationLabel'];
        foreach ($course['modules'] ?? [] as $i => $module) {
            foreach ($module['lessons'] ?? [] as $j => $lesson) {
                $course['modules'][$i]['lessons'][$j] = array_intersect_key($lesson, array_flip(array_merge($open, ['quizzes'])));
            }
        }
        foreach ($course['webinars'] ?? [] as $i => $webinar) {
            unset($course['webinars'][$i]['roomName'], $course['webinars'][$i]['recordingS3Key']);
        }
        unset($course['teacher']['email']);

        return $course;
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $course = Course::query()
            ->with([
                'teacher:id,full_name,email',
                'modules' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
                'modules.lessons' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
                'modules.lessons.quizzes' => fn ($q) => $q->orderBy('id'),
                'webinars' => fn ($q) => $q->orderBy('start_time')->orderBy('id'),
                'enrollments' => fn ($q) => $q->where('user_id', $request->user()->id),
            ])
            ->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }

        $data = Camel::keys($course->toArray());
        $enrolled = [$course->id => true];
        $mine = $course->enrollments->isNotEmpty() ? $enrolled : [];

        return response()->json(self::canSeeContent($request->user(), $course, $mine) ? VideoLinks::presentCourse($data, CourseAccess::canManage($request->user(), $course)) : self::hideContent($data));
    }

    public function store(Request $request): JsonResponse
    {
        $title = $request->input('title');
        $description = $request->input('description');
        if (! is_string($title) || Text::trim($title) === '' || mb_strlen($title) > 255) {
            return response()->json(['error' => 'Укажите название курса (до 255 символов)'], 400);
        }
        if ($description !== null && (! is_string($description) || mb_strlen($description) > self::MAX_TEXT)) {
            return response()->json(['error' => 'Описание должно быть строкой до '.self::MAX_TEXT.' символов'], 400);
        }

        $course = (new Course)->forceFill([
            'title' => $title,
            'description' => $description,
            'teacher_id' => $request->user()->id,
            'track' => Input::track($request->input('track')),
        ]);
        $course->save();

        $this->audit->log($request->user()->id, $request->user()->full_name ?: 'Преподаватель', "Курс «{$course->title}» опубликован");

        return response()->json(Camel::keys($course->toArray()));
    }

    public function storeModule(Request $request, string $id): JsonResponse
    {
        $course = Course::query()->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $course)) {
            return response()->json(['error' => 'Добавлять модули может владелец курса или администратор'], 403);
        }

        $title = $request->input('title');
        $orderNum = Input::orderNum($request->input('orderNum'));
        if (! is_string($title) || Text::trim($title) === '' || mb_strlen($title) > 255) {
            return response()->json(['error' => 'Укажите название модуля (до 255 символов)'], 400);
        }
        if ($orderNum === null) {
            return response()->json(['error' => 'Порядковый номер должен быть целым числом'], 400);
        }

        $module = $course->modules()->create(['title' => $title, 'order_num' => $orderNum]);

        return response()->json(Camel::keys($module->refresh()->toArray()));
    }

    /** Запись на курс идемпотентна: повторный вызов возвращает ту же запись. */
    public function enroll(Request $request, string $id): JsonResponse
    {
        $course = Course::query()->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        // Id берётся из найденной записи: collation MySQL регистронезависима, а в базу должен попасть канонический id.
        $id = $course->id;
        $userId = $request->user()->id;
        $find = fn () => Enrollment::query()->where('user_id', $userId)->where('course_id', $id)->first();

        $enrollment = $find();
        if ($enrollment === null) {
            try {
                $enrollment = (new Enrollment)->forceFill(['user_id' => $userId, 'course_id' => $id]);
                $enrollment->save();
            } catch (UniqueConstraintViolationException $exception) {
                // Две одновременные записи: вторая получает уже созданную (в Node она падала на уникальном индексе).
                $enrollment = $find();
            }
        }

        return response()->json(Camel::keys($enrollment->toArray()));
    }

    public function myEnrollments(Request $request): JsonResponse
    {
        $items = Enrollment::query()
            ->where('user_id', $request->user()->id)
            ->with([
                'course.teacher:id,full_name',
                'course.modules' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
                'course.modules.lessons' => fn ($q) => $q->orderBy('order_num')->orderBy('id'),
            ])
            ->orderBy('enrolled_at')->orderBy('id')
            ->get();

        return response()->json($items->map(function (Enrollment $e) {
            $data = Camel::keys($e->toArray());
            // Как select: { fullName: true } в Node: id преподавателя здесь не отдаётся.
            $data['course']['teacher'] = ['fullName' => $e->course->teacher->full_name];
            $data['course'] = VideoLinks::presentCourse($data['course'], CourseAccess::canManage(request()->user(), $e->course));

            return $data;
        })->all());
    }

    /** Курс с числом записей в форме Prisma: `_count: {enrollments: n}`. */
    private static function withCount(Course $course): array
    {
        $data = Camel::keys($course->toArray());
        unset($data['enrollmentsCount']);
        $data['_count'] = ['enrollments' => (int) $course->enrollments_count];

        return $data;
    }
}
