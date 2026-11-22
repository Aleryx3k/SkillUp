<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Аналитика преподавателя (backend/src/routes/api.ts: GET /analytics/course/:id, GET /analytics/overview).
 * Отличия от Node (D2): статистику курса с email студентов видит владелец курса или администратор (R5, R6);
 * несуществующий курс — 404; агрегаты считает база (COUNT/AVG), а не приложение по полной выгрузке попыток.
 */
class AnalyticsController extends Controller
{
    public function course(Request $request, string $id): JsonResponse
    {
        $course = Course::query()->find($id);
        if ($course === null) {
            return response()->json(['error' => 'Курс не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $course)) {
            return response()->json(['error' => 'Статистику курса видит его владелец или администратор'], 403);
        }

        $enrollments = Enrollment::query()->where('course_id', $id)->with('user:id,full_name,email')->orderBy('enrolled_at')->orderBy('id')->get();
        $quiz = DB::table('quiz_submissions')
            ->join('quizzes', 'quizzes.id', '=', 'quiz_submissions.quiz_id')
            ->join('lessons', 'lessons.id', '=', 'quizzes.lesson_id')
            ->join('modules', 'modules.id', '=', 'lessons.module_id')
            ->where('modules.course_id', $id)
            ->selectRaw('COUNT(*) AS n, COALESCE(SUM(quiz_submissions.score), 0) AS total')->first();

        $students = $enrollments->count();
        $completed = $enrollments->where('completed', true)->count();

        return response()->json([
            'students' => $students,
            'completed' => $completed,
            'completionRate' => $students ? (int) round($completed / $students * 100) : 0,
            'avgScore' => $quiz->n > 0 ? (int) round($quiz->total / $quiz->n) : 0,
            'enrollments' => $enrollments->map(fn (Enrollment $e) => Camel::keys($e->toArray()))->all(),
        ]);
    }

    /** Сводка: преподаватель — по своим курсам, администратор — по всем. */
    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();
        // Курсы области видимости — подзапросом, а не списком id: MySQL принимает не больше 65535 параметров.
        $scope = Course::query()->when($user->role !== Role::ADMIN, fn ($q) => $q->where('teacher_id', $user->id))->select('courses.id');

        $enrol = DB::table('enrollments')->whereIn('course_id', $scope)
            ->selectRaw('COUNT(*) AS n, COUNT(DISTINCT user_id) AS students, COALESCE(SUM(completed), 0) AS completed')->first();
        $quiz = DB::table('quiz_submissions')
            ->join('quizzes', 'quizzes.id', '=', 'quiz_submissions.quiz_id')
            ->join('lessons', 'lessons.id', '=', 'quizzes.lesson_id')
            ->join('modules', 'modules.id', '=', 'lessons.module_id')
            ->whereIn('modules.course_id', $scope)
            ->selectRaw('COUNT(*) AS n, COALESCE(SUM(quiz_submissions.score), 0) AS total')->first();
        $assignments = DB::table('assignment_submissions')
            ->join('assignments', 'assignments.id', '=', 'assignment_submissions.assignment_id')
            ->join('lessons', 'lessons.id', '=', 'assignments.lesson_id')
            ->join('modules', 'modules.id', '=', 'lessons.module_id')
            ->whereIn('modules.course_id', $scope)
            ->selectRaw("COALESCE(SUM(assignment_submissions.status <> 'GRADED'), 0) AS pending, COALESCE(SUM(assignment_submissions.status = 'GRADED'), 0) AS graded")->first();

        return response()->json([
            'courses' => (clone $scope)->count(),
            'students' => (int) $enrol->students,
            'enrollments' => (int) $enrol->n,
            'completed' => (int) $enrol->completed,
            'completionRate' => $enrol->n ? (int) round($enrol->completed / $enrol->n * 100) : 0,
            'avgQuizScore' => $quiz->n > 0 ? (int) round($quiz->total / $quiz->n) : 0,
            'quizAttempts' => (int) $quiz->n,
            'assignmentsPending' => (int) $assignments->pending,
            'assignmentsGraded' => (int) $assignments->graded,
        ]);
    }
}
