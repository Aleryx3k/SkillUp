<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Review;
use App\Models\User;
use App\Support\CourseAccess;
use App\Support\Js;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\PublicCatalogCache;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CacheAndPaginationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CourseAccess::flushCache();
        PublicCatalogCache::forgetAll();
    }

    protected function tearDown(): void
    {
        DB::disableQueryLog();
        PublicCatalogCache::forgetAll();
        CourseAccess::flushCache();
        parent::tearDown();
    }

    public function test_public_courses_cache_populate_hit_search_bypass_and_invalidation(): void
    {
        $admin = $this->makeUser(Role::ADMIN, 'cache-admin@skillup.ru', 'Админ Кэша');
        $teacher = $this->makeUser(Role::TEACHER, 'cache-teacher@skillup.ru', 'Преподаватель Кэша');
        $student = $this->makeUser(Role::STUDENT, 'cache-student@skillup.ru', 'Студент Кэша');

        $phpCourse = $this->makeCourse($teacher, 'PHP 7.4 Архитектура', 'Разработка под Open Server');
        $this->makeCourse($teacher, 'Python Аналитика', 'Обработка данных');

        PublicCatalogCache::forgetAll();
        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));

        // First request populates cache
        $first = $this->getJson('/v1/public/courses')->assertStatus(200);
        $this->assertCount(2, $first->json());
        $this->assertTrue(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));

        // Second request is served directly from cache (zero SQL queries on courses)
        DB::flushQueryLog();
        DB::enableQueryLog();
        $second = $this->getJson('/v1/public/courses')->assertStatus(200);
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertSame($first->json(), $second->json());
        $courseQueries = array_filter($queries, function (array $entry): bool {
            return stripos((string) ($entry['query'] ?? ''), 'courses') !== false;
        });
        $this->assertCount(0, $courseQueries);

        // Non-empty ?search=... bypasses cache and does not corrupt cached default list
        $searchRes = $this->getJson('/v1/public/courses?search=Python')->assertStatus(200);
        $this->assertCount(1, $searchRes->json());
        $this->assertSame('Python Аналитика', $searchRes->json('0.title'));
        $this->assertCount(2, Cache::get(PublicCatalogCache::KEY_COURSES_DEFAULT));

        // Creating a new course invalidates the public courses cache
        $teacherHeaders = ['Authorization' => 'Bearer '.$this->tokenFor($teacher)];
        $this->postJson('/v1/courses', [
            'title' => 'MySQL Индексы',
            'description' => 'Оптимизация запросов',
        ], $teacherHeaders)->assertStatus(200);

        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));
        $afterCourse = $this->getJson('/v1/public/courses')->assertStatus(200);
        $this->assertCount(3, $afterCourse->json());
        $this->assertTrue(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));

        // Review creation & approval invalidate the courses cache so rating updates
        (new Enrollment)->forceFill(['user_id' => $student->id, 'course_id' => $phpCourse->id])->save();
        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));
        $this->getJson('/v1/public/courses')->assertStatus(200);
        $this->assertTrue(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));

        $review = (new Review)->forceFill([
            'user_id' => $student->id,
            'course_id' => $phpCourse->id,
            'rating' => 5,
            'body' => 'Отличный практический курс по PHP!',
            'status' => 'PENDING',
        ]);
        $review->save();
        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));

        // Re-populate cache before admin approves the review
        $this->getJson('/v1/public/courses')->assertStatus(200);
        $this->assertTrue(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));

        $adminHeaders = ['Authorization' => 'Bearer '.$this->tokenFor($admin)];
        $this->patchJson('/v1/admin/reviews/'.$review->id, ['status' => 'APPROVED'], $adminHeaders)
            ->assertStatus(200);

        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));
        $afterReview = $this->getJson('/v1/public/courses')->assertStatus(200);
        $matched = null;
        foreach ($afterReview->json() as $item) {
            if ($item['id'] === $phpCourse->id) {
                $matched = $item;
                break;
            }
        }
        $this->assertNotNull($matched);
        $this->assertSame(1, $matched['rating']['count']);
        $this->assertEquals(5.0, $matched['rating']['average']);
    }

    public function test_public_teachers_cache_populate_hit_and_invalidation(): void
    {
        $admin = $this->makeUser(Role::ADMIN, 'tcache-admin@skillup.ru', 'Админ Преподавателей');
        $teacher = $this->makeUser(Role::TEACHER, 'tcache-teacher@skillup.ru', 'Ирина Соколова', 'Опыт 8 лет');
        $student = $this->makeUser(Role::STUDENT, 'tcache-student@skillup.ru', 'Будущий Преподаватель');

        PublicCatalogCache::forgetAll();
        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_TEACHERS));

        // First call populates teachers cache
        $first = $this->getJson('/v1/public/teachers')->assertStatus(200);
        $this->assertCount(1, $first->json());
        $this->assertSame('Ирина Соколова', $first->json('0.fullName'));
        $this->assertSame('Опыт 8 лет', $first->json('0.bio'));
        $this->assertTrue(Cache::has(PublicCatalogCache::KEY_TEACHERS));

        // Second call hits cache with zero SQL queries
        DB::flushQueryLog();
        DB::enableQueryLog();
        $second = $this->getJson('/v1/public/teachers')->assertStatus(200);
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertSame($first->json(), $second->json());
        $this->assertCount(0, $queries);

        // Teacher updating profile via PATCH /v1/auth/me invalidates teachers cache
        $teacherHeaders = ['Authorization' => 'Bearer '.$this->tokenFor($teacher)];
        $this->patchJson('/v1/auth/me', [
            'fullName' => 'Ирина Алексеевна Соколова',
            'bio' => 'Опыт 10 лет в PHP и MySQL',
        ], $teacherHeaders)->assertStatus(200);

        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_TEACHERS));
        $afterProfile = $this->getJson('/v1/public/teachers')->assertStatus(200);
        $this->assertSame('Ирина Алексеевна Соколова', $afterProfile->json('0.fullName'));
        $this->assertSame('Опыт 10 лет в PHP и MySQL', $afterProfile->json('0.bio'));
        $this->assertTrue(Cache::has(PublicCatalogCache::KEY_TEACHERS));

        // Creating a course invalidates teachers cache so the course appears in teacher card
        $this->postJson('/v1/courses', ['title' => 'Новый курс Ирины'], $teacherHeaders)->assertStatus(200);
        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_TEACHERS));
        $afterCourse = $this->getJson('/v1/public/teachers')->assertStatus(200);
        $this->assertCount(1, $afterCourse->json('0.courses'));
        $this->assertSame('Новый курс Ирины', $afterCourse->json('0.courses.0.title'));

        // Promoting a user to TEACHER invalidates teachers cache
        $adminHeaders = ['Authorization' => 'Bearer '.$this->tokenFor($admin)];
        $this->patchJson('/v1/admin/users/'.$student->id.'/role', ['role' => Role::TEACHER], $adminHeaders)
            ->assertStatus(200);
        $this->assertFalse(Cache::has(PublicCatalogCache::KEY_TEACHERS));
    }

    public function test_public_catalog_cache_works_with_database_driver_without_tags(): void
    {
        $previousDriver = config('cache.default');
        config()->set('cache.default', 'database');
        Cache::forgetDriver('database');

        try {
            $calls = 0;
            $first = PublicCatalogCache::rememberCourses([], function () use (&$calls): array {
                $calls++;

                return [['id' => 'c1', 'title' => 'DB Cached']];
            });
            $second = PublicCatalogCache::rememberCourses([], function () use (&$calls): array {
                $calls++;

                return [['id' => 'c2', 'title' => 'Should Not Run']];
            });

            $this->assertSame(1, $calls);
            $this->assertSame($first, $second);

            // Filtered variant key is also tracked and cleared without Cache::tags()
            $filtered = PublicCatalogCache::rememberCourses(['track' => 1], function (): array {
                return [['id' => 'c-track-1']];
            });
            $this->assertSame([['id' => 'c-track-1']], $filtered);
            $this->assertTrue(Cache::has(PublicCatalogCache::coursesKey(['track' => 1])));

            $teachers = PublicCatalogCache::rememberTeachers(function (): array {
                return [['id' => 't1', 'fullName' => 'Преподаватель']];
            });
            $this->assertCount(1, $teachers);
            $this->assertTrue(Cache::has(PublicCatalogCache::KEY_TEACHERS));

            PublicCatalogCache::forgetAll();
            $this->assertFalse(Cache::has(PublicCatalogCache::KEY_COURSES_DEFAULT));
            $this->assertFalse(Cache::has(PublicCatalogCache::coursesKey(['track' => 1])));
            $this->assertFalse(Cache::has(PublicCatalogCache::KEY_TEACHERS));
        } finally {
            config()->set('cache.default', $previousDriver);
        }
    }

    public function test_optional_pagination_for_courses_me_courses_and_admin_users(): void
    {
        $admin = $this->makeUser(Role::ADMIN, 'pag-admin@skillup.ru', 'Админ Пагинации');
        $teacher = $this->makeUser(Role::TEACHER, 'pag-teacher@skillup.ru', 'Преподаватель Пагинации');
        $student = $this->makeUser(Role::STUDENT, 'pag-student1@skillup.ru', 'Студент 1');
        $this->makeUser(Role::STUDENT, 'pag-student2@skillup.ru', 'Студент 2');
        $this->makeUser(Role::STUDENT, 'pag-student3@skillup.ru', 'Студент 3');
        $this->makeUser(Role::STUDENT, 'pag-student4@skillup.ru', 'Студент 4');

        // 5 courses with deterministic created_at ordering
        $baseTime = Carbon::parse('2026-08-01 10:00:00', 'UTC');
        for ($i = 1; $i <= 5; $i++) {
            $course = (new Course)->forceFill([
                'title' => "Курс №{$i}",
                'description' => "Описание курса {$i}",
                'teacher_id' => $teacher->id,
                'created_at' => $baseTime->copy()->addMinutes($i),
            ]);
            $course->save();
        }

        $studentHeaders = ['Authorization' => 'Bearer '.$this->tokenFor($student)];
        $adminHeaders = ['Authorization' => 'Bearer '.$this->tokenFor($admin)];

        // 1. GET /v1/courses — flat array by default (SPA contract), paginated when ?page=&per_page= given
        $coursesFlat = $this->getJson('/v1/courses', $studentHeaders)->assertStatus(200)->json();
        $this->assertTrue(Js::isList($coursesFlat));
        $this->assertCount(5, $coursesFlat);
        $this->assertArrayNotHasKey('meta', $coursesFlat);

        $coursesPage1 = $this->getJson('/v1/courses?page=1&per_page=2', $studentHeaders)
            ->assertStatus(200)
            ->assertJsonStructure(['data', 'meta' => ['page', 'perPage', 'total', 'lastPage']])
            ->json();
        $this->assertCount(2, $coursesPage1['data']);
        $this->assertSame(['page' => 1, 'perPage' => 2, 'total' => 5, 'lastPage' => 3], $coursesPage1['meta']);

        $coursesPage3 = $this->getJson('/v1/courses?page=3&per_page=2', $studentHeaders)->assertStatus(200)->json();
        $this->assertCount(1, $coursesPage3['data']);
        $this->assertSame(['page' => 3, 'perPage' => 2, 'total' => 5, 'lastPage' => 3], $coursesPage3['meta']);
        $this->assertNotSame($coursesPage1['data'][0]['id'], $coursesPage3['data'][0]['id']);

        // per_page clamping (>100 -> 100)
        $coursesClamped = $this->getJson('/v1/courses?per_page=500', $studentHeaders)->assertStatus(200)->json();
        $this->assertSame(1, $coursesClamped['meta']['page']);
        $this->assertSame(100, $coursesClamped['meta']['perPage']);
        $this->assertCount(5, $coursesClamped['data']);

        // 2. GET /v1/me/courses — flat array by default, paginated when ?page=&per_page= given
        $meCoursesFlat = $this->getJson('/v1/me/courses', $studentHeaders)->assertStatus(200)->json();
        $this->assertTrue(Js::isList($meCoursesFlat));
        $this->assertCount(5, $meCoursesFlat);

        $meCoursesPage1 = $this->getJson('/v1/me/courses?page=1&per_page=2', $studentHeaders)
            ->assertStatus(200)
            ->assertJsonStructure(['data', 'meta' => ['page', 'perPage', 'total', 'lastPage']])
            ->json();
        $this->assertCount(2, $meCoursesPage1['data']);
        $this->assertSame(['page' => 1, 'perPage' => 2, 'total' => 5, 'lastPage' => 3], $meCoursesPage1['meta']);
        $this->assertArrayHasKey('progress', $meCoursesPage1['data'][0]);
        $this->assertArrayHasKey('enrolled', $meCoursesPage1['data'][0]);

        $meCoursesPage2 = $this->getJson('/v1/me/courses?page=2&per_page=2', $studentHeaders)->assertStatus(200)->json();
        $this->assertCount(2, $meCoursesPage2['data']);
        $this->assertNotSame($meCoursesPage1['data'][0]['id'], $meCoursesPage2['data'][0]['id']);

        // Dashboard remains unaffected (flat courses list inside dashboard payload)
        $dashboard = $this->getJson('/v1/me/dashboard', $studentHeaders)->assertStatus(200)->json();
        $this->assertTrue(Js::isList($dashboard['courses']));
        $this->assertCount(5, $dashboard['courses']);

        // 3. GET /v1/admin/users — flat array by default, paginated when ?page=&per_page= given
        $usersFlat = $this->getJson('/v1/admin/users', $adminHeaders)->assertStatus(200)->json();
        $this->assertTrue(Js::isList($usersFlat));
        $this->assertCount(6, $usersFlat);

        $usersPage1 = $this->getJson('/v1/admin/users?page=1&per_page=2', $adminHeaders)
            ->assertStatus(200)
            ->assertJsonStructure(['data', 'meta' => ['page', 'perPage', 'total', 'lastPage']])
            ->json();
        $this->assertCount(2, $usersPage1['data']);
        $this->assertSame(['page' => 1, 'perPage' => 2, 'total' => 6, 'lastPage' => 3], $usersPage1['meta']);
        $this->assertArrayHasKey('coursesCount', $usersPage1['data'][0]);

        $usersPage2 = $this->getJson('/v1/admin/users?page=2&per_page=2', $adminHeaders)->assertStatus(200)->json();
        $this->assertCount(2, $usersPage2['data']);
        $this->assertNotSame($usersPage1['data'][0]['id'], $usersPage2['data'][0]['id']);

        // Non-positive page/per_page clamp safely to 1
        $usersMinClamped = $this->getJson('/v1/admin/users?page=0&per_page=-5', $adminHeaders)->assertStatus(200)->json();
        $this->assertSame(1, $usersMinClamped['meta']['page']);
        $this->assertSame(1, $usersMinClamped['meta']['perPage']);
        $this->assertCount(1, $usersMinClamped['data']);
    }

    private function makeUser(string $role, string $email, string $fullName, ?string $bio = null): User
    {
        $user = (new User)->forceFill([
            'email' => $email,
            'password_hash' => Passwords::hash('password123'),
            'full_name' => $fullName,
            'role' => $role,
            'bio' => $bio,
        ]);
        $user->save();

        return $user;
    }

    private function makeCourse(User $teacher, string $title, ?string $description = null): Course
    {
        $course = (new Course)->forceFill([
            'title' => $title,
            'description' => $description,
            'teacher_id' => $teacher->id,
        ]);
        $course->save();

        return $course;
    }

    private function tokenFor(User $user): string
    {
        return app(JwtTokens::class)->issue($user);
    }
}
