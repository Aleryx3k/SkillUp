<?php

namespace App\Support;

use App\Http\Controllers\Api\WebinarController;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

/**
 * Права на курс (R5, R7 в docs/PHP_DESIGN.md): править курс может его владелец и администратор,
 * читать урок и получать за него прогресс — записанный студент, владелец и администратор.
 *
 * isEnrolled() кэширует результат в рамках текущего HTTP-запроса: при просмотре видео контроллер
 * вызывает его из status(), playlist(), key() — без лишних SQL-запросов и без утечки между запросами.
 */
final class CourseAccess
{
    /** @var array<string, bool> кэш «userId:courseId» → enrolled; привязан к текущему объекту Request. */
    private static array $enrolledCache = [];

    private static ?int $cacheRequestId = null;

    private static function syncRequestScope(): void
    {
        $reqId = self::currentRequestId();
        if (self::$cacheRequestId !== $reqId) {
            self::$enrolledCache = [];
            self::$cacheRequestId = $reqId;
        }
    }

    private static function currentRequestId(): ?int
    {
        if (function_exists('app')) {
            try {
                $app = app();
                if ($app !== null && $app->bound('request')) {
                    $req = $app->make('request');

                    return is_object($req) ? spl_object_id($req) : null;
                }
            } catch (\Throwable $e) {
                return null;
            }
        }

        return null;
    }

    public static function canManage(User $user, Course $course): bool
    {
        return $user->role === Role::ADMIN || $course->teacher_id === $user->id || $course->co_teacher_id === $user->id;
    }

    public static function canAccess(User $user, Course $course): bool
    {
        return self::canManage($user, $course) || self::isEnrolled($user, $course->id);
    }

    public static function markEnrolled(string $userId, string $courseId): void
    {
        self::syncRequestScope();
        self::$enrolledCache[$userId.':'.$courseId] = true;
    }

    public static function isEnrolled(User $user, ?string $courseId): bool
    {
        if ($courseId === null || $courseId === '') {
            return false;
        }

        self::syncRequestScope();
        $key = $user->id . ':' . $courseId;

        if (array_key_exists($key, self::$enrolledCache)) {
            return self::$enrolledCache[$key];
        }

        return self::$enrolledCache[$key] = Enrollment::query()
            ->where('user_id', $user->id)
            ->where('course_id', $courseId)
            ->exists();
    }

    /** Сброс кэша (для тестов и длинных процессов). */
    public static function flushCache(): void
    {
        self::$enrolledCache = [];
        self::$cacheRequestId = null;
        if (class_exists(WebinarController::class)) {
            WebinarController::flushCache();
        }
    }
}
