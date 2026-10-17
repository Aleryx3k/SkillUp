<?php

namespace App\Support;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;

/**
 * Права на курс (R5, R7 в docs/PHP_DESIGN.md): править курс может его владелец и администратор,
 * читать урок и получать за него прогресс — записанный студент, владелец и администратор.
 */
final class CourseAccess
{
    public static function canManage(User $user, Course $course): bool
    {
        return $user->role === 'ADMIN' || $course->teacher_id === $user->id;
    }

    public static function isEnrolled(User $user, string $courseId): bool
    {
        return Enrollment::query()->where('user_id', $user->id)->where('course_id', $courseId)->exists();
    }
}
