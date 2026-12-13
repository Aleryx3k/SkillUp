<?php

namespace App\Http\Resources;

use App\Models\ApiDate;
use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Review;
use App\Models\User;
use App\Support\Camel;
use App\Support\Text;
use App\Support\VideoLinks;
use Illuminate\Database\Eloquent\Builder;

/**
 * Сериализация курсов, преподавателей и отзывов для публичной витрины (/v1/public/*)
 * и авторизованного каталога (/v1/courses). Сохраняет точные camelCase-ключи SPA и Node-контракта.
 */
final class CoursePayload
{
    /** Базовый запрос публичной витрины курсов со счётчиками модулей/уроков/студентов и рейтингом. */
    public static function publicQuery(): Builder
    {
        return Course::query()
            ->select('courses.*')
            ->addSelect([
                'lessons_count' => Lesson::query()
                    ->selectRaw('count(*)')
                    ->join('modules', 'modules.id', '=', 'lessons.module_id')
                    ->whereColumn('modules.course_id', 'courses.id'),
            ])
            ->withCount([
                'modules',
                'enrollments',
                'reviews as reviews_count' => fn ($q) => $q->where('status', 'APPROVED'),
            ])
            ->withAvg(['reviews as reviews_avg' => fn ($q) => $q->where('status', 'APPROVED')], 'rating');
    }

    /** Карточка курса в публичном каталоге (/v1/public/courses). */
    public static function publicSummary(Course $course): array
    {
        return [
            'id' => $course->id,
            'title' => $course->title,
            'description' => $course->description,
            'track' => $course->track,
            'durationHours' => (int) $course->duration_hours,
            'price' => (int) $course->price,
            'teacher' => $course->teacher === null ? null : [
                'id' => $course->teacher->id,
                'fullName' => $course->teacher->full_name,
            ],
            'coTeacher' => $course->relationLoaded('coTeacher') && $course->coTeacher !== null ? [
                'id' => $course->coTeacher->id,
                'fullName' => $course->coTeacher->full_name,
            ] : null,
            'modulesCount' => (int) $course->modules_count,
            'lessonsCount' => (int) $course->lessons_count,
            'studentsCount' => (int) $course->enrollments_count,
            'rating' => [
                'count' => (int) $course->reviews_count,
                'average' => $course->reviews_avg === null ? null : round((float) $course->reviews_avg, 1),
            ],
            'createdAt' => ApiDate::format($course->created_at),
            // Категории курса (направление, формат, уровень) — для фильтров каталога.
            'categories' => $course->relationLoaded('categories')
                ? $course->categories->map(fn (Category $category) => [
                    'id' => $category->id,
                    'name' => $category->name,
                    'slug' => $category->slug,
                    'kind' => $category->kind,
                ])->all()
                : [],
        ];
    }

    /**
     * Подробная карточка курса для публичной витрины (/v1/public/courses/{id}).
     *
     * @param  iterable<int, Review>  $reviews
     */
    public static function publicDetail(Course $course, iterable $reviews): array
    {
        $reviewItems = [];
        foreach ($reviews as $review) {
            $reviewItems[] = self::publicReview($review, null);
        }

        return array_merge(self::publicSummary($course), [
            'teacher' => $course->teacher === null ? null : [
                'id' => $course->teacher->id,
                'fullName' => $course->teacher->full_name,
                'bio' => $course->teacher->bio,
            ],
            'modules' => $course->modules->map(fn ($m) => [
                'id' => $m->id,
                'title' => $m->title,
                'lessons' => $m->lessons->map(fn ($l) => ['id' => $l->id, 'title' => $l->title])->all(),
            ])->all(),
            'reviews' => $reviewItems,
        ]);
    }

    /** Карточка преподавателя на публичной витрине (/v1/public/teachers). */
    public static function publicTeacher(User $teacher): array
    {
        $courses = $teacher->coursesTaught->map(function (Course $c) {
            return [
                'id' => $c->id,
                'title' => $c->title,
                'description' => $c->description,
                'durationHours' => (int) $c->duration_hours,
                'price' => (int) $c->price,
                'studentsCount' => (int) ($c->getAttribute('enrollments_count') ?? 0),
                'categories' => $c->relationLoaded('categories')
                    ? $c->categories->map(fn (Category $cat) => [
                        'id' => $cat->id,
                        'name' => $cat->name,
                        'slug' => $cat->slug,
                        'kind' => $cat->kind,
                    ])->all()
                    : [],
            ];
        })->all();

        $coCourses = $teacher->relationLoaded('coCourses')
            ? $teacher->coCourses->map(fn (Course $c) => [
                'id' => $c->id,
                'title' => $c->title,
                'durationHours' => (int) $c->duration_hours,
                'price' => (int) $c->price,
            ])->all()
            : [];

        $studentsCount = $teacher->coursesTaught->sum(fn (Course $c) => (int) ($c->getAttribute('enrollments_count') ?? 0));

        return [
            'id' => $teacher->id,
            'fullName' => $teacher->full_name,
            'bio' => $teacher->bio,
            'avatarUrl' => $teacher->avatar_url,
            'coursesCount' => count($courses),
            'studentsCount' => (int) $studentsCount,
            'courses' => $courses,
            'coCourses' => $coCourses,
        ];
    }

    /** Публичный отзыв: имя и первая буква фамилии («Анна К.»). */
    public static function publicReview(Review $review, ?Course $course): array
    {
        $fullName = $review->user === null ? '' : $review->user->full_name;
        $parts = preg_split('/\s+/u', Text::trim((string) $fullName)) ?: [];
        $author = ($parts[0] ?? '') === ''
            ? 'Студент'
            : $parts[0].(isset($parts[1]) && $parts[1] !== '' ? ' '.mb_substr($parts[1], 0, 1).'.' : '');

        return [
            'id' => $review->id,
            'rating' => $review->rating,
            'text' => $review->body,
            'author' => $author,
            'course' => $course === null ? null : ['id' => $course->id, 'title' => $course->title],
            'createdAt' => ApiDate::format($review->created_at),
        ];
    }

    /** Элемент авторизованного каталога (/v1/courses) с _count.enrollments и сокрытием контента для незаписанных. */
    public static function catalogItem(Course $course, bool $canSeeContent, bool $canManage): array
    {
        $data = Camel::keys($course->toArray());
        unset($data['enrollmentsCount']);
        $data['_count'] = ['enrollments' => (int) $course->enrollments_count];

        return $canSeeContent ? VideoLinks::presentCourse($data, $canManage) : self::hideContent($data);
    }

    /** Подробная карточка курса в авторизованном API (/v1/courses/{id}). */
    public static function detail(Course $course, bool $canSeeContent, bool $canManage): array
    {
        $data = Camel::keys($course->toArray());

        return $canSeeContent ? VideoLinks::presentCourse($data, $canManage) : self::hideContent($data);
    }

    /**
     * Для незаписанных пользователей каталог показывает только структуру: без текста уроков,
     * ссылок на видео, комнат/записей вебинаров и email преподавателя.
     */
    public static function hideContent(array $course): array
    {
        $open = ['id', 'moduleId', 'title', 'orderNum', 'durationLabel'];
        foreach ($course['modules'] ?? [] as $i => $module) {
            foreach ($module['lessons'] ?? [] as $j => $lesson) {
                $course['modules'][$i]['lessons'][$j] = array_intersect_key($lesson, array_flip(array_merge($open, ['quizzes'])));
            }
        }
        foreach ($course['webinars'] ?? [] as $i => $webinar) {
            unset($course['webinars'][$i]['roomName'], $course['webinars'][$i]['recordingS3Key']);
        }
        unset($course['teacher']['email']);

        return $course;
    }
}
