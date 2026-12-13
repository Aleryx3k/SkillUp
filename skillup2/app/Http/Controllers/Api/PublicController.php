<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CoursePayload;
use App\Models\ApiDate;
use App\Models\Category;
use App\Models\Course;
use App\Models\CourseApplication;
use App\Models\Review;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use App\Models\User;
use App\Services\Captcha;
use App\Services\Notifications;
use App\Support\PublicCatalogCache;
use App\Support\Role;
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
        if ($search !== null && ! is_string($search)) {
            return response()->json(['error' => 'Поисковый запрос должен быть строкой'], 400);
        }

        // Фильтр по категориям: ?category=frontend,ui-ux (слаги) или идентификаторы; ?kind=DIRECTION|FORMAT|LEVEL.
        $categoryIds = $this->categoryFilter($request);
        if ($categoryIds === null) {
            return response()->json(['error' => 'Фильтр категорий: до 20 значений, вид DIRECTION, FORMAT или LEVEL'], 400);
        }

        $trimmedSearch = is_string($search) ? Text::trim($search) : '';

        if ($trimmedSearch === '') {
            $rawCategory = $request->query('category');
            $cacheFilters = [
                'category' => is_array($rawCategory) ? implode(',', $rawCategory) : (is_string($rawCategory) ? $rawCategory : null),
                'kind' => is_string($request->query('kind')) ? $request->query('kind') : null,
            ];
            $items = PublicCatalogCache::rememberCourses($cacheFilters, function () use ($categoryIds): array {
                $query = CoursePayload::publicQuery()
                    ->with(['teacher:id,full_name', 'coTeacher:id,full_name', 'categories:id,name,slug,kind'])
                    ->orderByDesc('created_at')->orderByDesc('id');
                if ($categoryIds !== []) {
                    $query->whereHas('categories', fn ($q) => $q->whereIn('categories.id', $categoryIds));
                }

                return $query
                    ->limit(100)
                    ->get()
                    ->map(fn (Course $c) => CoursePayload::publicSummary($c))
                    ->all();
            });

            return response()->json($items);
        }

        $term = mb_substr($trimmedSearch, 0, self::MAX_SEARCH);
        $like = '%'.addcslashes($term, '%_\\').'%';
        $query = CoursePayload::publicQuery()
            ->with(['teacher:id,full_name', 'coTeacher:id,full_name', 'categories:id,name,slug,kind'])
            ->where(fn ($q) => $q->where('courses.title', 'like', $like)->orWhere('courses.description', 'like', $like))
            ->orderByDesc('created_at')->orderByDesc('id');
        if ($categoryIds !== []) {
            $query->whereHas('categories', fn ($q) => $q->whereIn('categories.id', $categoryIds));
        }

        $items = $query
            ->limit(100)
            ->get()
            ->map(fn (Course $c) => CoursePayload::publicSummary($c))
            ->all();

        return response()->json($items);
    }

    /**
     * Идентификаторы категорий из запроса: пустой массив — фильтра нет, null — ошибка ввода.
     *
     * @return list<string>|null
     */
    private function categoryFilter(Request $request): ?array
    {
        $raw = $request->query('category');
        if ($raw === null || $raw === '') {
            return [];
        }
        $values = is_array($raw) ? $raw : explode(',', (string) $raw);
        $values = array_values(array_filter(array_map(fn ($v) => Text::trim((string) $v), $values), fn ($v) => $v !== ''));
        if ($values === [] || count($values) > 20) {
            return null;
        }

        $kind = $request->query('kind');
        if ($kind !== null && ! in_array($kind, ['DIRECTION', 'FORMAT', 'LEVEL'], true)) {
            return null;
        }

        $bySlug = Category::query()->whereIn('slug', $values)
            ->when($kind !== null, fn ($q) => $q->where('kind', $kind))
            ->pluck('id')->all();

        $uuids = array_values(array_filter($values, fn ($v) => preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $v) === 1));
        $byId = $uuids === [] ? [] : Category::query()->whereIn('id', $uuids)
            ->when($kind !== null, fn ($q) => $q->where('kind', $kind))
            ->pluck('id')->all();

        $ids = array_values(array_unique(array_merge($bySlug, $byId)));

        // Категория указана, но не найдена: возвращаем «нет курсов», а не весь каталог.
        return $ids === [] ? ['00000000-0000-0000-0000-000000000000'] : $ids;
    }

    public function course(string $id): JsonResponse
    {
        $course = CoursePayload::publicQuery()
            ->with([
                'categories:id,name,slug,kind',
                'teacher:id,full_name,bio',
                'coTeacher:id,full_name',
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

        return response()->json(CoursePayload::publicDetail($course, $reviews));
    }

    // ------------------------------------------------------------------ преподаватели (портфолио)

    public function teachers(): JsonResponse
    {
        $items = PublicCatalogCache::rememberTeachers(function (): array {
            return User::query()->where('role', Role::TEACHER)
                ->with([
                    'coursesTaught' => fn ($q) => $q->select('id', 'title', 'description', 'teacher_id', 'duration_hours', 'price')
                        ->withCount('enrollments')
                        ->with('categories:id,name,slug,kind')
                        ->orderBy('title'),
                    'coCourses' => fn ($q) => $q->select('id', 'title', 'co_teacher_id', 'duration_hours', 'price')->orderBy('title'),
                ])
                ->orderBy('full_name')->orderBy('id')->limit(200)->get()
                ->filter(fn (User $t) => $t->bio !== null || $t->coursesTaught->isNotEmpty() || $t->coCourses->isNotEmpty())
                ->map(fn (User $t) => CoursePayload::publicTeacher($t))
                ->values()
                ->all();
        });

        return response()->json($items);
    }

    public function teacher(string $id): JsonResponse
    {
        $teacher = User::query()->where('role', Role::TEACHER)
            ->with([
                'coursesTaught' => fn ($q) => $q->select('id', 'title', 'description', 'teacher_id', 'duration_hours', 'price')
                    ->withCount('enrollments')
                    ->with('categories:id,name,slug,kind')
                    ->orderBy('title'),
                'coCourses' => fn ($q) => $q->select('id', 'title', 'co_teacher_id', 'duration_hours', 'price')->orderBy('title'),
            ])
            ->find($id);
        if ($teacher === null) {
            return response()->json(['error' => 'Преподаватель не найден'], 404);
        }

        return response()->json(CoursePayload::publicTeacher($teacher));
    }

    // ------------------------------------------------------------------ отзывы

    public function reviews(Request $request): JsonResponse
    {
        $limit = $request->query('limit');
        $limit = is_string($limit) && ctype_digit($limit) ? max(1, min(50, (int) $limit)) : 12;
        $rows = Review::query()->with(['user:id,full_name', 'course:id,title'])->where('status', 'APPROVED')
            ->orderByDesc('created_at')->orderByDesc('id')->limit($limit)->get();

        return response()->json($rows->map(fn (Review $r) => CoursePayload::publicReview($r, $r->course))->all());
    }

    /** Публично — имя и первая буква фамилии («Анна К.»): полное имя студента без его согласия на сайт не выносится. */
    public static function presentReview(Review $r, ?Course $course): array
    {
        return CoursePayload::publicReview($r, $course);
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
            $this->notifications->sendMany(
                User::query()->where('role', Role::ADMIN)->pluck('id')->all(),
                'application',
                'Новая заявка на курс',
                "{$name}, {$email}",
                '/admin'
            );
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
        $this->notifications->sendMany(
            User::query()->where('role', Role::ADMIN)->pluck('id')->all(),
            'support',
            'Новое обращение в поддержку',
            $name,
            '/admin'
        );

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
