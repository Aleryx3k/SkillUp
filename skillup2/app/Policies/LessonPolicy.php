<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use App\Support\CourseAccess;
use App\Support\Role;

/**
 * Права на урок: просмотр — записанный студент, владелец курса и администратор;
 * создание/изменение/удаление — владелец курса и администратор.
 */
class LessonPolicy
{
    public function view(User $user, Lesson $lesson): bool
    {
        $course = $this->courseOf($lesson);

        return $course !== null && CourseAccess::canAccess($user, $course);
    }

    public function create(User $user, ?Course $course = null): bool
    {
        if ($course !== null) {
            return CourseAccess::canManage($user, $course);
        }

        return in_array($user->role, [Role::TEACHER, Role::ADMIN], true);
    }

    public function update(User $user, Lesson $lesson): bool
    {
        $course = $this->courseOf($lesson);

        return $course !== null && CourseAccess::canManage($user, $course);
    }

    public function delete(User $user, Lesson $lesson): bool
    {
        $course = $this->courseOf($lesson);

        return $course !== null && CourseAccess::canManage($user, $course);
    }

    private function courseOf(Lesson $lesson): ?Course
    {
        if ($lesson->exists && (! $lesson->relationLoaded('module') || ($lesson->module !== null && ! $lesson->module->relationLoaded('course')))) {
            $lesson->loadMissing('module.course');
        }
        $module = $lesson->module;

        return $module === null ? null : $module->course;
    }
}
