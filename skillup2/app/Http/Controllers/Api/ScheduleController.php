<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Webinar;
use App\Support\Camel;
use App\Support\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * GET /v1/schedule: вебинары курсов, на которые есть запись; у преподавателя и администратора
 * к ним добавляются вебинары, которые ведёт он сам (как в Node).
 */
class ScheduleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $enrolled = DB::table('enrollments')->where('user_id', $user->id)->select('course_id');
        $isStaff = in_array($user->role, [Role::TEACHER, Role::ADMIN], true);

        $webinars = Webinar::query()
            ->where(fn ($q) => $isStaff
                ? $q->where('teacher_id', $user->id)->orWhereIn('course_id', $enrolled)
                : $q->whereIn('course_id', $enrolled))
            ->with(['course:id,title', 'teacher:id,full_name'])
            ->orderBy('start_time')->orderBy('id')
            ->limit(500)
            ->get();

        return response()->json($webinars->map(function (Webinar $w) {
            $data = Camel::keys($w->toArray());
            // Как select в Node: у курса только title, у преподавателя только fullName.
            $data['course'] = ['title' => $w->course->title];
            $data['teacher'] = ['fullName' => $w->teacher->full_name];

            return $data;
        })->all());
    }
}
