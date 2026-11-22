<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Review;
use App\Services\Captcha;
use App\Support\CourseAccess;
use App\Support\PublicCatalogCache;
use App\Support\Sql;
use App\Support\Text;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Отзыв студента о курсе (ТЗ FR-30, BR-13). Писать может только записанный на курс студент, один отзыв на курс;
 * на сайте отзыв появляется после одобрения администратором (модерация: AdminPublicController).
 */
class ReviewController extends Controller
{
    /**
     * @readonly
     */
    private Captcha $captcha;
    public const MIN_TEXT = 10;

    public const MAX_TEXT = 1000;

    public function __construct(Captcha $captcha)
    {
        $this->captcha = $captcha;
    }

    public function store(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $course = Course::query()->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        if (CourseAccess::canManage($user, $course) || ! CourseAccess::isEnrolled($user, $id)) {
            return response()->json(['error' => 'Оставить отзыв может студент, записанный на курс'], 403);
        }
        if (! $this->captcha->passes($request)) {
            return response()->json(['error' => 'Неверный ответ на проверочный вопрос'], 400);
        }
        $rating = $request->input('rating');
        $text = $request->input('text');
        if (! is_int($rating) || $rating < 1 || $rating > 5) {
            return response()->json(['error' => 'Оценка — целое число от 1 до 5'], 400);
        }
        $text = is_string($text) ? Text::trim($text) : '';
        if (mb_strlen($text) < self::MIN_TEXT || mb_strlen($text) > self::MAX_TEXT || ! Text::valid($text)) {
            return response()->json(['error' => 'Отзыв — от '.self::MIN_TEXT.' до '.self::MAX_TEXT.' символов'], 400);
        }
        if (Review::query()->where('user_id', $user->id)->where('course_id', $id)->exists()) {
            return response()->json(['error' => 'Вы уже оставили отзыв об этом курсе'], 409);
        }

        try {
            (new Review)->forceFill(['user_id' => $user->id, 'course_id' => $id, 'rating' => $rating, 'body' => $text, 'status' => 'PENDING'])->save();
            PublicCatalogCache::forgetCourses();
        } catch (QueryException $exception) {
            if (! Sql::isUniqueViolation($exception)) {
                throw $exception;
            }

            return response()->json(['error' => 'Вы уже оставили отзыв об этом курсе'], 409);
        }

        return response()->json(['ok' => true, 'status' => 'PENDING']);
    }
}
