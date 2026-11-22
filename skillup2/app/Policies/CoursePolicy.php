<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\User;
use App\Support\CourseAccess;
use App\Support\Role;

/**
 * Права на курс: просмотр содержимого — записанный студент, владелец и администратор;
 * создание — преподаватель и администратор; изменение/удаление/управление — владелец и администратор.
 */
class CoursePolicy
{
    public function view(User $user, Course $course): bool
    {
        return CourseAccess::canAccess($user, $course);
    }

    public function create(User $user): bool
    {
        return in_array($user->role, [Role::TEACHER, Role::ADMIN], true);
    }

    public function update(User $user, Course $course): bool
    {
        return CourseAccess::canManage($user, $course);
    }

    public function delete(User $user, Course $course): bool
    {
        return CourseAccess::canManage($user, $course);
    }

    public function manage(User $user, Course $course): bool
    {
        return CourseAccess::canManage($user, $course);
    }
}
