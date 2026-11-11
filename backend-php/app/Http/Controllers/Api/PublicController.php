<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\Course;
use App\Models\CourseApplication;
use App\Models\Lesson;
use App\Models\Review;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\Captcha;
use App\Services\Notifications;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Публичная часть сайта без входа (ТЗ FR-29…FR-34): каталог курсов с поиском, преподаватели, отзывы, контакты, капча,
 * заявка на курс и обращение в техподдержку. Читать можно всё, что уже видно гостю на лендинге; содержимое уроков
 * (видео, материалы, форум) и почта пользователей здесь не отдаются никогда. Формы закрыты капчей и ограничением частоты.
 * Таблиц Node-версии это не касается: модели и миграция новые (2026_10_26_000031).
 */
class PublicController extends Controller
{
    /**
     * @readonly
     */
    private Captcha $captcha;
    /**
     * @readonly
     */
    private Notifications $notifications;
    public const MAX_SEARCH = 100;

    public const MAX_MESSAGE = 1000;

    public const MAX_TICKET_TEXT = 2000;

    public const MAX_TICKET_MESSAGES = 200;

    public function __construct(Captcha $captcha, Notifications $notifications)
    {
        $this->captcha = $captcha;
        $this->notifications = $notifications;
    }

    public function captcha(): JsonResponse
    {
        return response()->json($this->captcha->challenge());
    }

    public function contacts(): JsonResponse
    {
        return response()->json(config('skillup.contacts'));
    }

    // ------------------------------------------------------------------ каталог

    public function courses(Request $request): JsonResponse
    {
        $search = $request->query('search');
        $query = Course::query()
            ->select('courses.*')
            ->addSelect(['lessons_count' => Lesson::query()->selectRaw('count(*)')->join('modules', 'modules.id', '=', 'lessons.module_id')->whereColumn('modules.course_id', 'courses.id')])
            ->withCount(['modules', 'enrollments', 'reviews as reviews_count' => fn ($q) => $q->where('status', 'APPROVED')])
            ->withAvg(['reviews as reviews_avg' => fn ($q) => $q->where('status', 'APPROVED')], 'rating')
            ->with('teacher:id,full_name')
            ->orderByDesc('created_at')->orderByDesc('id');

        if (is_string($search) && Text::trim($search) !== '') {
            $term = mb_substr(Text::trim($search), 0, self::MAX_SEARCH);
            $like = '%'.addcslashes($term, '%_\\').'%';
            $query->where(fn ($q) => $q->where('courses.title', 'like', $like)->orWhere('courses.description', 'like', $like));
        } elseif ($search !== null && ! is_string($search)) {
            return response()->json(['error' => 'Поисковый запрос должен быть строкой'], 400);
        }

        return response()->json($query->limit(100)->get()->map(fn (Course $c) => self::presentCourse($c))->all());
    }

    public function course(string $id): JsonResponse
    {
        $course = Course::query()
            ->select('courses.*')
            ->addSelect(['lessons_count' => Lesson::query()->selectRaw('count(*)')->join('modules', 'modules.id', '=', 'lessons.module_id')->whereColumn('modules.course_id', 'courses.id')])
            ->withCount(['modules', 'enrollments', 'reviews as reviews_count' => fn ($q) => $q->where('status', 'APPROVED')])
            ->withAvg(['reviews as reviews_avg' => fn ($q) => $q->where('status', 'APPROVED')], 'rating')
            ->with([
                'teacher:id,full_name,bio',
                // Программа курса: только названия модулей и уроков (без видео, материалов и текстов).
                'modules' => fn ($q) => $q->select('id', 'course_id', 'title', 'order_num')->orderBy('order_num')->orderBy('id'),
                'modules.lessons' => fn ($q) => $q->select('id', 'module_id', 'title', 'order_num')->orderBy('order_num')->orderBy('id'),
            ])
            ->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }

        $reviews = Review::query()->with('user:id,full_name')->where('course_id', $id)->where('status', 'APPROVED')
            ->orderByDesc('created_at')->orderByDesc('id')->limit(50)->get();

        return response()->json(self::presentCourse($course) + [
            'teacher' => $course->teacher === null ? null : ['id' => $course->teacher->id, 'fullName' => $course->teacher->full_name, 'bio' => $course->teacher->bio],
            'modules' => $course->modules->map(fn ($m) => ['id' => $m->id, 'title' => $m->title, 'lessons' => $m->lessons->map(fn ($l) => ['id' => $l->id, 'title' => $l->title])->all()])->all(),
            'reviews' => $reviews->map(fn (Review $r) => self::presentReview($r, null))->all(),
        ]);
    }

    private static function presentCourse(Course $c): array
    {
        return [
            'id' => $c->id,
            'title' => $c->title,
            'description' => $c->description,
            'track' => $c->track,
            'teacher' => $c->teacher === null ? null : ['id' => $c->teacher->id, 'fullName' => $c->teacher->full_name],
            'modulesCount' => (int) $c->modules_count,
            'lessonsCount' => (int) $c->lessons_count,
            'studentsCount' => (int) $c->enrollments_count,
            'rating' => ['count' => (int) $c->reviews_count, 'average' => $c->reviews_avg === null ? null : round((float) $c->reviews_avg, 1)],
            'createdAt' => ApiDate::format($c->created_at),
        ];
    }

    // ------------------------------------------------------------------ преподаватели (портфолио)

    public function teachers(): JsonResponse
    {
        $teachers = User::query()->where('role', 'TEACHER')
            ->with(['taughtCourses' => fn ($q) => $q->select('id', 'title', 'teacher_id')->orderBy('title')])
            ->orderBy('full_name')->orderBy('id')->limit(200)->get()
            ->filter(fn (User $t) => $t->bio !== null || $t->taughtCourses->isNotEmpty());

        return response()->json($teachers->map(fn (User $t) => self::presentTeacher($t))->values()->all());
    }

    public function teacher(string $id): JsonResponse
    {
        $teacher = User::query()->where('role', 'TEACHER')->with(['taughtCourses' => fn ($q) => $q->select('id', 'title', 'teacher_id')->orderBy('title')])->find($id);
        if ($teacher === null) {
            return response()->json(['error' => 'Преподаватель не найден'], 404);
        }

        return response()->json(self::presentTeacher($teacher));
    }

    private static function presentTeacher(User $t): array
    {
        return [
            'id' => $t->id,
            'fullName' => $t->full_name,
            'bio' => $t->bio,
            'courses' => $t->taughtCourses->map(fn ($c) => ['id' => $c->id, 'title' => $c->title])->all(),
        ];
    }

    // ------------------------------------------------------------------ отзывы

    public function reviews(Request $request): JsonResponse
    {
        $limit = $request->query('limit');
        $limit = is_string($limit) && ctype_digit($limit) ? max(1, min(50, (int) $limit)) : 12;
        $rows = Review::query()->with(['user:id,full_name', 'course:id,title'])->where('status', 'APPROVED')
            ->orderByDesc('created_at')->orderByDesc('id')->limit($limit)->get();

        return response()->json($rows->map(fn (Review $r) => self::presentReview($r, $r->course))->all());
    }

    /** Публично — имя и первая буква фамилии («Анна К.»): полное имя студента без его согласия на сайт не выносится. */
    public static function presentReview(Review $r, ?Course $course): array
    {
        $fullName = $r->user === null ? '' : $r->user->full_name;
        $parts = preg_split('/\s+/u', Text::trim((string) $fullName)) ?: [];
        $author = ($parts[0] ?? '') === '' ? 'Студент' : $parts[0].(isset($parts[1]) && $parts[1] !== '' ? ' '.mb_substr($parts[1], 0, 1).'.' : '');

        return [
            'id' => $r->id,
            'rating' => $r->rating,
            'text' => $r->body,
            'author' => $author,
            'course' => $course === null ? null : ['id' => $course->id, 'title' => $course->title],
            'createdAt' => ApiDate::format($r->created_at),
        ];
    }

    // ------------------------------------------------------------------ заявка на курс

    public function apply(Request $request): JsonResponse
    {
        if (! $this->captcha->passes($request)) {
            return response()->json(['error' => 'Неверный ответ на проверочный вопрос'], 400);
        }
        $name = $request->input('name');
        $email = $request->input('email');
        $phone = $request->input('phone');
        $message = $request->input('message');
        $courseId = $request->input('courseId');

        $name = is_string($name) ? Text::trim($name) : '';
        $email = is_string($email) ? AuthController::normalizeEmail($email) : '';
        if ($name === '' || mb_strlen($name) > AuthController::MAX_LENGTH) {
            return response()->json(['error' => 'Укажите имя'], 400);
        }
        if ($error = AuthController::nameError($name) ?? AuthController::emailError($email)) {
            return response()->json(['error' => $error], 400);
        }
        if ($phone !== null && $phone !== '' && (! is_string($phone) || ! preg_match('/^[0-9+()\-\s]{5,40}$/', $phone))) {
            return response()->json(['error' => 'Некорректный номер телефона'], 400);
        }
        if ($message !== null && (! is_string($message) || mb_strlen($message) > self::MAX_MESSAGE || ! Text::valid($message))) {
            return response()->json(['error' => 'Комментарий — до '.self::MAX_MESSAGE.' символов'], 400);
        }
        if ($courseId !== null && $courseId !== '') {
            if (! is_string($courseId) || ! preg_match('/^[0-9a-f-]{36}$/i', $courseId) || ! Course::query()->whereKey($courseId)->exists()) {
                return response()->json(['error' => 'Курс не найден'], 400);
            }
        } else {
            $courseId = null;
        }

        // Повторная заявка того же человека на тот же курс в течение суток не плодит записей (двойной щелчок, повторная отправка).
        $duplicate = CourseApplication::query()->where('email', $email)->where('status', 'NEW')
            ->where('created_at', '>', now()->subDay())
            ->when($courseId === null, fn ($q) => $q->whereNull('course_id'), fn ($q) => $q->where('course_id', $courseId))->exists();
        if (! $duplicate) {
            $app = (new CourseApplication)->forceFill([
                'name' => $name,
                'email' => $email,
                'phone' => is_string($phone) && $phone !== '' ? $phone : null,
                'course_id' => $courseId,
                'message' => is_string($message) && Text::trim($message) !== '' ? Text::trim($message) : null,
            ]);
            $app->save();
            foreach (User::query()->where('role', 'ADMIN')->pluck('id') as $adminId) {
                $this->notifications->send($adminId, 'application', 'Новая заявка на курс', "{$name}, {$email}", '/admin');
            }
        }

        return response()->json(['ok' => true]);
    }

    // ------------------------------------------------------------------ техподдержка (окно на странице «Контакты»)

    public function createTicket(Request $request): JsonResponse
    {
        if (! $this->captcha->passes($request)) {
            return response()->json(['error' => 'Неверный ответ на проверочный вопрос'], 400);
        }
        $name = $request->input('name');
        $email = $request->input('email');
        $text = $request->input('text');
        $name = is_string($name) ? Text::trim($name) : '';
        $email = is_string($email) ? AuthController::normalizeEmail($email) : '';
        if ($name === '' || mb_strlen($name) > AuthController::MAX_LENGTH) {
            return response()->json(['error' => 'Укажите имя'], 400);
        }
        if ($error = AuthController::nameError($name) ?? AuthController::emailError($email)) {
            return response()->json(['error' => $error], 400);
        }
        if (($error = self::textError($text)) !== null) {
            return response()->json(['error' => $error], 400);
        }

        $ticket = DB::transaction(function () use ($name, $email, $text) {
            $ticket = (new SupportTicket)->forceFill(['token' => bin2hex(random_bytes(20)), 'name' => $name, 'email' => $email, 'status' => 'OPEN']);
            $ticket->save();
            (new SupportMessage)->forceFill(['ticket_id' => $ticket->id, 'author' => 'USER', 'body' => Text::trim($text)])->save();

            return $ticket;
        });
        foreach (User::query()->where('role', 'ADMIN')->pluck('id') as $adminId) {
            $this->notifications->send($adminId, 'support', 'Новое обращение в поддержку', $name, '/admin');
        }

        // Токен отдаётся один раз: по нему гость читает ответы. Почта в ответ не возвращается.
        return response()->json(['id' => $ticket->id, 'token' => $ticket->token]);
    }

    public function ticket(string $token): JsonResponse
    {
        $ticket = SupportTicket::query()->where('token', $token)->first();
        if ($ticket === null) {
            return response()->json(['error' => 'Обращение не найдено'], 404);
        }

        return response()->json(self::presentTicket($ticket, false));
    }

    public function ticketMessage(Request $request, string $token): JsonResponse
    {
        $ticket = SupportTicket::query()->where('token', $token)->first();
        if ($ticket === null) {
            return response()->json(['error' => 'Обращение не найдено'], 404);
        }
        $text = $request->input('text');
        if (($error = self::textError($text)) !== null) {
            return response()->json(['error' => $error], 400);
        }
        if ($ticket->status === 'CLOSED') {
            return response()->json(['error' => 'Обращение закрыто. Создайте новое'], 409);
        }
        if ($ticket->messages()->count() >= self::MAX_TICKET_MESSAGES) {
            return response()->json(['error' => 'В обращении слишком много сообщений. Создайте новое'], 429);
        }

        (new SupportMessage)->forceFill(['ticket_id' => $ticket->id, 'author' => 'USER', 'body' => Text::trim($text)])->save();
        $ticket->forceFill(['updated_at' => now()])->save();

        return response()->json(self::presentTicket($ticket->refresh(), false));
    }

    /**
     * @param mixed $text
     */
    private static function textError($text): ?string
    {
        if (! is_string($text) || Text::trim($text) === '') {
            return 'Напишите сообщение';
        }
        if (mb_strlen($text) > self::MAX_TICKET_TEXT || ! Text::valid($text)) {
            return 'Сообщение — до '.self::MAX_TICKET_TEXT.' символов';
        }

        return null;
    }

    /** Форма обращения; для администратора добавляются почта и id (токен гостя не отдаётся нигде, кроме создания). */
    public static function presentTicket(SupportTicket $t, bool $forStaff): array
    {
        $data = [
            'id' => $t->id,
            'status' => $t->status,
            'name' => $t->name,
            'createdAt' => ApiDate::format($t->created_at),
            'updatedAt' => ApiDate::format($t->updated_at),
            'messages' => $t->messages()->orderBy('created_at')->orderBy('id')->get()->map(fn (SupportMessage $m) => [
                'id' => $m->id, 'author' => $m->author, 'text' => $m->body, 'createdAt' => ApiDate::format($m->created_at),
            ])->all(),
        ];

        return $forStaff ? $data + ['email' => $t->email] : $data;
    }
}
