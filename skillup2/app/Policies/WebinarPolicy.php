<?php

namespace App\Policies;

use App\Http\Controllers\Api\WebinarController;
use App\Models\Course;
use App\Models\User;
use App\Models\Webinar;
use App\Support\CourseAccess;
use App\Support\Role;

/**
 * Права на вебинар: просмотр/участие — ведущий, владелец курса, администратор или записанный на курс;
 * создание — владелец курса или администратор; управление/эфир/запись/отчёт — ведущий, владелец курса или администратор.
 */
class WebinarPolicy
{
    public function view(User $user, Webinar $webinar): bool
    {
        return $this->manage($user, $webinar)
            || ($webinar->course_id !== null && CourseAccess::isEnrolled($user, $webinar->course_id));
    }

    public function create(User $user, ?Course $course = null): bool
    {
        if ($course !== null) {
            return CourseAccess::canManage($user, $course);
        }

        return in_array($user->role, [Role::TEACHER, Role::ADMIN], true);
    }

    public function update(User $user, Webinar $webinar): bool
    {
        return $this->manage($user, $webinar);
    }

    public function delete(User $user, Webinar $webinar): bool
    {
        return $this->manage($user, $webinar);
    }

    public function manage(User $user, Webinar $webinar): bool
    {
        return WebinarController::privileged($webinar, $user);
    }

    public function attend(User $user, Webinar $webinar): bool
    {
        return $this->view($user, $webinar);
    }
}
