<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\Course;
use App\Models\ForumPost;
use App\Models\ForumThread;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Форум курса (api.ts: GET/POST /forum/:courseId, POST /forum/thread/:threadId/posts, .../resolve).
 * Отличия от Node (D2): несуществующий курс или тема — 404 (в Node тема/пост без курса вешали запрос);
 * пустые название и текст — 400; «решено» принимает только true/false, переключение атомарно;
 * отметку ставит владелец курса или администратор (R5); читать и писать — записанные, владелец курса и администратор
 * (решение владельца: форум закрыт записью, как уроки; в Node он был открыт любому вошедшему).
 */
class ForumController extends Controller
{
    private const MAX_CONTENT = 20000;

    /**
     * @param mixed $content
     */
    private static function contentError($content): ?string
    {
        if (! is_string($content) || Text::trim($content) === '') {
            return 'Напишите текст сообщения';
        }
        if (! Text::valid($content)) {
            return 'Текст содержит недопустимые символы';
        }

        return mb_strlen($content) > self::MAX_CONTENT ? 'Сообщение длиннее '.self::MAX_CONTENT.' символов' : null;
    }

    private static function denied(Request $request, Course $course): ?JsonResponse
    {
        return CourseAccess::canAccess($request->user(), $course)
            ? null
            : response()->json(['error' => 'Запишитесь на курс, чтобы открыть форум'], 403);
    }

    public function index(Request $request, string $courseId): JsonResponse
    {
        $course = Course::query()->find($courseId);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        if ($denied = self::denied($request, $course)) {
            return $denied;
        }
        $courseId = $course->id;
        $threads = ForumThread::query()
            ->where('course_id', $courseId)
            ->with([
                'author:id,full_name,role',
                'posts' => fn ($q) => $q->orderBy('created_at')->orderBy('id'),
                'posts.author:id,full_name,role',
            ])
            ->orderByDesc('created_at')->orderByDesc('id')
            ->limit(500)
            ->get();

        return response()->json($threads->map(fn (ForumThread $t) => [
            'id' => $t->id,
            'courseId' => $t->course_id,
            'title' => $t->title,
            'author' => $t->author->full_name,
            'authorRole' => $t->author->role,
            'isResolved' => (bool) $t->is_resolved,
            'createdAt' => ApiDate::format($t->created_at),
            'replies' => $t->posts->map(fn (ForumPost $p) => [
                'id' => $p->id,
                'author' => $p->author->full_name,
                'content' => $p->content,
                'createdAt' => ApiDate::format($p->created_at),
            ])->all(),
        ])->all());
    }

    public function store(Request $request, string $courseId): JsonResponse
    {
        $course = Course::query()->find($courseId);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        if ($denied = self::denied($request, $course)) {
            return $denied;
        }
        $courseId = $course->id;
        $title = $request->input('title');
        $content = $request->input('content');
        if (! is_string($title) || Text::trim($title) === '' || mb_strlen($title) > 255) {
            return response()->json(['error' => 'Укажите заголовок темы (до 255 символов)'], 400);
        }
        if (! Text::valid($title)) {
            return response()->json(['error' => 'Заголовок содержит недопустимые символы'], 400);
        }
        if ($error = self::contentError($content)) {
            return response()->json(['error' => $error], 400);
        }

        $userId = $request->user()->id;
        $thread = DB::transaction(function () use ($courseId, $userId, $title, $content) {
            $thread = (new ForumThread)->forceFill(['course_id' => $courseId, 'author_id' => $userId, 'title' => $title]);
            $thread->save();
            $post = (new ForumPost)->forceFill(['thread_id' => $thread->id, 'author_id' => $userId, 'content' => $content]);
            $post->save();

            return $thread->setRelation('posts', collect([$post]));
        });

        return response()->json(Camel::keys($thread->toArray()));
    }

    public function reply(Request $request, string $threadId): JsonResponse
    {
        $thread = ForumThread::query()->with('course')->find($threadId);
        if ($thread === null) {
            return response()->json(['error' => 'Тема не найдена'], 404);
        }
        if ($denied = self::denied($request, $thread->course)) {
            return $denied;
        }
        $threadId = $thread->id;
        $content = $request->input('content');
        if ($error = self::contentError($content)) {
            return response()->json(['error' => $error], 400);
        }

        $post = (new ForumPost)->forceFill(['thread_id' => $threadId, 'author_id' => $request->user()->id, 'content' => $content]);
        $post->save();
        $post->load('author:id,full_name,role');
        $data = Camel::keys($post->toArray());
        $data['author'] = ['fullName' => $post->author->full_name, 'role' => $post->author->role];

        return response()->json($data);
    }

    /** Без `isResolved` в теле отметка переключается, с ним — выставляется. */
    public function resolve(Request $request, string $threadId): JsonResponse
    {
        $thread = ForumThread::query()->with('course')->find($threadId);
        if ($thread === null) {
            return response()->json(['error' => 'Тема не найдена'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $thread->course)) {
            return response()->json(['error' => 'Отмечать темы решёнными может владелец курса или администратор'], 403);
        }

        if ($request->json()->has('isResolved')) {
            $value = $request->json('isResolved');
            if (! is_bool($value)) {
                return response()->json(['error' => 'isResolved должно быть true или false'], 400);
            }
            ForumThread::query()->whereKey($threadId)->update(['is_resolved' => $value]);
        } else {
            // Атомарное переключение: два одновременных запроса не затирают друг друга.
            ForumThread::query()->whereKey($threadId)->update(['is_resolved' => DB::raw('NOT is_resolved')]);
        }

        return response()->json(['id' => $threadId, 'isResolved' => (bool) ForumThread::query()->whereKey($threadId)->value('is_resolved')]);
    }
}
