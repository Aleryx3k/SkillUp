<?php

namespace App\Policies;

use App\Models\Assignment;
use App\Models\Course;
use App\Models\Module;
use App\Models\User;
use App\Support\CourseAccess;
use App\Support\Role;

/**
 * Права на задание: просмотр — записанный, владелец курса и администратор;
 * создание/изменение/удаление/проверка — владелец курса и администратор;
 * сдача ответа — только записанный на курс студент (R7).
 */
class AssignmentPolicy
{
    public function view(User $user, Assignment $assignment): bool
    {
        $course = $this->courseOf($assignment);

        return $course !== null && CourseAccess::canAccess($user, $course);
    }

    public function create(User $user, ?Course $course = null): bool
    {
        if ($course !== null) {
            return CourseAccess::canManage($user, $course);
        }

        return in_array($user->role, [Role::TEACHER, Role::ADMIN], true);
    }

    public function update(User $user, Assignment $assignment): bool
    {
        $course = $this->courseOf($assignment);

        return $course !== null && CourseAccess::canManage($user, $course);
    }

    public function delete(User $user, Assignment $assignment): bool
    {
        $course = $this->courseOf($assignment);

        return $course !== null && CourseAccess::canManage($user, $course);
    }

    public function submit(User $user, Assignment $assignment): bool
    {
        $module = $this->moduleOf($assignment);
        $courseId = $module === null ? null : $module->course_id;

        return $courseId !== null && CourseAccess::isEnrolled($user, $courseId);
    }

    public function grade(User $user, Assignment $assignment): bool
    {
        $course = $this->courseOf($assignment);

        return $course !== null && CourseAccess::canManage($user, $course);
    }

    private function moduleOf(Assignment $assignment): ?Module
    {
        if ($assignment->exists && (! $assignment->relationLoaded('lesson') || ($assignment->lesson !== null && ! $assignment->lesson->relationLoaded('module')))) {
            $assignment->loadMissing('lesson.module');
        }
        $lesson = $assignment->lesson;

        return $lesson === null ? null : $lesson->module;
    }

    private function courseOf(Assignment $assignment): ?Course
    {
        $module = $this->moduleOf($assignment);
        if ($module === null) {
            return null;
        }
        if ($module->exists && ! $module->relationLoaded('course')) {
            $module->loadMissing('course');
        }

        return $module->course;
    }
}
