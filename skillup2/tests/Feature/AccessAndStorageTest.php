<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\WebinarController;
use App\Http\Controllers\StorageController;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\ForumThread;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\User;
use App\Models\Webinar;
use App\Services\FileStorage;
use App\Support\CourseAccess;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use ReflectionMethod;
use Tests\TestCase;

class AccessAndStorageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CourseAccess::flushCache();
        Storage::fake('skillup');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        CourseAccess::flushCache();
        parent::tearDown();
    }

    public function test_storage_recordings_permissions_and_null_course_guard(): void
    {
        $courseOwner = $this->makeUser(Role::TEACHER, 'course-owner');
        $webinarTeacher = $this->makeUser(Role::TEACHER, 'webinar-teacher');
        $otherTeacher = $this->makeUser(Role::TEACHER, 'other-teacher');
        $enrolledStudent = $this->makeUser(Role::STUDENT, 'enrolled');
        $outsiderStudent = $this->makeUser(Role::STUDENT, 'outsider');
        $admin = $this->makeUser(Role::ADMIN, 'admin');

        $course = (new Course)->forceFill([
            'title' => 'Курс с записью',
            'teacher_id' => $courseOwner->id,
        ]);
        $course->save();

        (new Enrollment)->forceFill([
            'user_id' => $enrolledStudent->id,
            'course_id' => $course->id,
        ])->save();

        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $webinarTeacher->id,
            'title' => 'Вебинар с записью',
            'room_name' => 'room-rec-' . uniqid(),
            'start_time' => Carbon::now('UTC'),
            'end_time' => Carbon::now('UTC')->addHour(),
        ]);
        $webinar->save();

        $key = 'recordings/' . $webinar->id . '.mp4';
        $webinar->forceFill(['recording_s3_key' => $key])->save();
        FileStorage::disk()->put($key, 'fake-mp4-bytes');

        // Unauthenticated -> 401
        $this->get('/storage/' . $key)->assertStatus(401);

        // Permitted: webinar teacher, course owner, admin, enrolled student
        $this->getWithJwt('/storage/' . $key, $webinarTeacher)->assertStatus(200);
        $this->getWithJwt('/storage/' . $key, $courseOwner)->assertStatus(200);
        $this->getWithJwt('/storage/' . $key, $admin)->assertStatus(200);
        $this->getWithJwt('/storage/' . $key, $enrolledStudent)->assertStatus(200);

        // Denied: non-enrolled student, unrelated teacher
        $this->getWithJwt('/storage/' . $key, $outsiderStudent)->assertStatus(403);
        $this->getWithJwt('/storage/' . $key, $otherTeacher)->assertStatus(403);

        // course_id === null guards must not throw TypeError and must deny unauthorized users
        $this->assertFalse(CourseAccess::isEnrolled($outsiderStudent, null));

        $nullCourseWebinar = (new Webinar)->forceFill([
            'course_id' => null,
            'teacher_id' => $webinarTeacher->id,
        ]);
        $privileged = new ReflectionMethod(WebinarController::class, 'privileged');
        $privileged->setAccessible(true);
        $this->assertTrue($privileged->invoke(null, $nullCourseWebinar, $webinarTeacher));
        $this->assertFalse($privileged->invoke(null, $nullCourseWebinar, $outsiderStudent));

        // Non-existent recording key denies non-admin cleanly
        $mayRead = new ReflectionMethod(StorageController::class, 'mayRead');
        $mayRead->setAccessible(true);
        $controller = app(StorageController::class);
        $this->assertFalse($mayRead->invoke($controller, $outsiderStudent, 'recordings/does-not-exist.mp4'));
    }

    public function test_storage_submissions_permissions_and_eager_loading(): void
    {
        $teacher = $this->makeUser(Role::TEACHER, 'sub-teacher');
        $otherTeacher = $this->makeUser(Role::TEACHER, 'sub-other-teacher');
        $author = $this->makeUser(Role::STUDENT, 'sub-author');
        $peerStudent = $this->makeUser(Role::STUDENT, 'sub-peer');
        $admin = $this->makeUser(Role::ADMIN, 'sub-admin');

        $course = (new Course)->forceFill(['title' => 'Курс ДЗ', 'teacher_id' => $teacher->id]);
        $course->save();

        (new Enrollment)->forceFill(['user_id' => $author->id, 'course_id' => $course->id])->save();
        (new Enrollment)->forceFill(['user_id' => $peerStudent->id, 'course_id' => $course->id])->save();

        /** @var Module $module */
        $module = $course->modules()->create(['title' => 'Модуль 1', 'order_num' => 1]);
        /** @var Lesson $lesson */
        $lesson = $module->lessons()->create(['title' => 'Урок 1', 'order_num' => 1]);
        $assignment = (new Assignment)->forceFill([
            'lesson_id' => $lesson->id,
            'title' => 'Задание 1',
            'max_score' => 100,
        ]);
        $assignment->save();

        $key = 'submissions/hw-' . uniqid() . '.txt';
        FileStorage::disk()->put($key, 'homework content');

        $submission = (new AssignmentSubmission)->forceFill([
            'assignment_id' => $assignment->id,
            'student_id' => $author->id,
            'content' => 'My solution',
            'file_url' => FileStorage::url($key),
        ]);
        $submission->save();

        // Allowed: submission author, course teacher, admin
        $this->getWithJwt('/storage/' . $key, $author)->assertStatus(200);
        $this->getWithJwt('/storage/' . $key, $teacher)->assertStatus(200);
        $this->getWithJwt('/storage/' . $key, $admin)->assertStatus(200);

        // Denied: another enrolled student, unrelated teacher
        $this->getWithJwt('/storage/' . $key, $peerStudent)->assertStatus(403);
        $this->getWithJwt('/storage/' . $key, $otherTeacher)->assertStatus(403);
    }

    public function test_webinar_negative_access_and_leave_idempotency(): void
    {
        $teacher = $this->makeUser(Role::TEACHER, 'web-teacher');
        $otherTeacher = $this->makeUser(Role::TEACHER, 'web-other-teacher');
        $enrolled = $this->makeUser(Role::STUDENT, 'web-enrolled');
        $outsider = $this->makeUser(Role::STUDENT, 'web-outsider');

        $course = (new Course)->forceFill(['title' => 'Курс Вебинаров', 'teacher_id' => $teacher->id]);
        $course->save();
        (new Enrollment)->forceFill(['user_id' => $enrolled->id, 'course_id' => $course->id])->save();

        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'title' => 'Эфир 1',
            'room_name' => 'room-neg-' . uniqid(),
            'start_time' => Carbon::parse('2026-06-01 12:00:00', 'UTC'),
            'end_time' => Carbon::parse('2026-06-01 13:00:00', 'UTC'),
        ]);
        $webinar->save();

        // Student cannot create webinar
        $this->postJsonWithJwt('/v1/webinars', [
            'courseId' => $course->id,
            'title' => 'Unauthorized webinar',
            'startTime' => '2026-06-01T14:00:00Z',
            'endTime' => '2026-06-01T15:00:00Z',
        ], $enrolled)->assertStatus(403);

        // Another teacher cannot create webinar in someone else's course
        $this->postJsonWithJwt('/v1/webinars', [
            'courseId' => $course->id,
            'title' => 'Hijacked webinar',
            'startTime' => '2026-06-01T14:00:00Z',
            'endTime' => '2026-06-01T15:00:00Z',
        ], $otherTeacher)->assertStatus(403);

        // Non-enrolled student cannot access webinar, token, attendance, or leave
        $this->getJsonWithJwt('/v1/webinars/' . $webinar->id, $outsider)->assertStatus(403);
        $this->getJsonWithJwt('/v1/webinars/' . $webinar->id . '/token', $outsider)->assertStatus(403);
        $this->postJsonWithJwt('/v1/webinars/' . $webinar->id . '/attendance', [], $outsider)->assertStatus(403);
        $this->postJsonWithJwt('/v1/webinars/' . $webinar->id . '/attendance/leave', [], $outsider)->assertStatus(403);

        // Enrolled student cannot toggle live or view report
        $this->postJsonWithJwt('/v1/webinars/' . $webinar->id . '/live', ['isLive' => true], $enrolled)->assertStatus(403);
        $this->getJsonWithJwt('/v1/webinars/' . $webinar->id . '/report', $enrolled)->assertStatus(403);

        // Non-existent webinar returns 404 on leave
        $this->postJsonWithJwt('/v1/webinars/00000000-0000-0000-0000-000000000000/attendance/leave', [], $enrolled)
            ->assertStatus(404);

        // Enrolled student attendance heartbeat + repeated leave idempotency
        Carbon::setTestNow(Carbon::parse('2026-06-01 12:00:00', 'UTC'));
        $this->postJsonWithJwt('/v1/webinars/' . $webinar->id . '/attendance', [], $enrolled)
            ->assertStatus(201)
            ->assertJson(['durationSec' => 0]);

        Carbon::setTestNow(Carbon::parse('2026-06-01 12:00:40', 'UTC'));
        $this->postJsonWithJwt('/v1/webinars/' . $webinar->id . '/attendance/leave', [], $enrolled)
            ->assertStatus(200)
            ->assertJson(['ok' => true, 'durationSec' => 40]);

        // Repeated leave 100 seconds later must NOT inflate durationSec
        Carbon::setTestNow(Carbon::parse('2026-06-01 12:02:20', 'UTC'));
        $this->postJsonWithJwt('/v1/webinars/' . $webinar->id . '/attendance/leave', [], $enrolled)
            ->assertStatus(200)
            ->assertJson(['ok' => true, 'durationSec' => 40]);
    }

    public function test_forum_and_admin_negative_access_control(): void
    {
        $teacher = $this->makeUser(Role::TEACHER, 'forum-teacher');
        $otherTeacher = $this->makeUser(Role::TEACHER, 'forum-other-teacher');
        $enrolled = $this->makeUser(Role::STUDENT, 'forum-enrolled');
        $outsider = $this->makeUser(Role::STUDENT, 'forum-outsider');

        $course = (new Course)->forceFill(['title' => 'Курс Форума', 'teacher_id' => $teacher->id]);
        $course->save();
        (new Enrollment)->forceFill(['user_id' => $enrolled->id, 'course_id' => $course->id])->save();

        $thread = (new ForumThread)->forceFill([
            'course_id' => $course->id,
            'author_id' => $enrolled->id,
            'title' => 'Вопрос по уроку',
        ]);
        $thread->save();

        // Outsider cannot read, create thread, or reply in forum
        $this->getJsonWithJwt('/v1/forum/' . $course->id, $outsider)->assertStatus(403);
        $this->postJsonWithJwt('/v1/forum/' . $course->id, ['title' => 'Spam', 'content' => 'Text'], $outsider)->assertStatus(403);
        $this->postJsonWithJwt('/v1/forum/thread/' . $thread->id . '/posts', ['content' => 'Spam reply'], $outsider)->assertStatus(403);

        // Enrolled student and unrelated teacher cannot resolve thread
        $this->postJsonWithJwt('/v1/forum/thread/' . $thread->id . '/resolve', ['isResolved' => true], $enrolled)->assertStatus(403);
        $this->postJsonWithJwt('/v1/forum/thread/' . $thread->id . '/resolve', ['isResolved' => true], $otherTeacher)->assertStatus(403);

        // Course owner can resolve thread
        $this->postJsonWithJwt('/v1/forum/thread/' . $thread->id . '/resolve', ['isResolved' => true], $teacher)
            ->assertStatus(200)
            ->assertJson(['id' => $thread->id, 'isResolved' => true]);

        // Admin endpoints reject guests (401) and non-admins (403)
        $this->getJson('/v1/admin/users')->assertStatus(401);
        foreach ([$enrolled, $teacher] as $nonAdmin) {
            $this->getJsonWithJwt('/v1/admin/users', $nonAdmin)->assertStatus(403);
            $this->postJsonWithJwt('/v1/admin/users', [
                'email' => 'x@skillup.ru',
                'password' => 'password123',
                'fullName' => 'X',
            ], $nonAdmin)->assertStatus(403);
            $this->patchJsonWithJwt('/v1/admin/users/' . $enrolled->id . '/role', ['role' => Role::ADMIN], $nonAdmin)->assertStatus(403);
            $this->getJsonWithJwt('/v1/admin/audit', $nonAdmin)->assertStatus(403);
        }
    }

    public function test_request_scoped_cache_isolation_in_course_access_and_webinar_controller(): void
    {
        $teacher1 = $this->makeUser(Role::TEACHER, 'cache-t1');
        $teacher2 = $this->makeUser(Role::TEACHER, 'cache-t2');
        $student = $this->makeUser(Role::STUDENT, 'cache-student');

        $course = (new Course)->forceFill(['title' => 'Курс Кэш', 'teacher_id' => $teacher1->id]);
        $course->save();

        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $teacher1->id,
            'title' => 'Вебинар Кэш',
            'room_name' => 'room-cache-' . uniqid(),
            'start_time' => Carbon::now('UTC'),
            'end_time' => Carbon::now('UTC')->addHour(),
        ]);
        $webinar->save();

        // Bind Request #1
        app()->instance('request', Request::create('/request-1'));
        $this->assertFalse(CourseAccess::isEnrolled($student, $course->id));

        // Insert enrollment directly in DB while still on Request #1 -> cached false within same request
        (new Enrollment)->forceFill(['user_id' => $student->id, 'course_id' => $course->id])->save();
        $this->assertFalse(CourseAccess::isEnrolled($student, $course->id));

        // New Request #2 automatically invalidates CourseAccess cache via spl_object_id(request())
        app()->instance('request', Request::create('/request-2'));
        $this->assertTrue(CourseAccess::isEnrolled($student, $course->id));

        // Check WebinarController::$courseTeacherCache isolation across requests
        $privileged = new ReflectionMethod(WebinarController::class, 'privileged');
        $privileged->setAccessible(true);

        $this->assertFalse($privileged->invoke(null, $webinar, $teacher2));

        // Change course teacher directly in DB while still on Request #2 -> cached false
        DB::table('courses')->where('id', $course->id)->update(['teacher_id' => $teacher2->id]);
        $this->assertFalse($privileged->invoke(null, $webinar, $teacher2));

        // New Request #3 invalidates WebinarController cache automatically
        app()->instance('request', Request::create('/request-3'));
        $this->assertTrue($privileged->invoke(null, $webinar, $teacher2));

        // CourseAccess::flushCache() resets both caches immediately even within the same request
        DB::table('courses')->where('id', $course->id)->update(['teacher_id' => $teacher1->id]);
        $this->assertTrue($privileged->invoke(null, $webinar, $teacher2));
        CourseAccess::flushCache();
        $this->assertFalse($privileged->invoke(null, $webinar, $teacher2));
    }

    private function makeUser(string $role, string $prefix): User
    {
        $user = (new User)->forceFill([
            'email' => $prefix . '-' . uniqid() . '@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => ucfirst($prefix),
            'role' => $role,
        ]);
        $user->save();

        return $user;
    }

    /**
     * @return \Illuminate\Testing\TestResponse
     */
    private function getWithJwt(string $uri, User $user)
    {
        $token = app(JwtTokens::class)->issue($user);

        return $this->get($uri, ['Authorization' => 'Bearer ' . $token]);
    }

    /**
     * @return \Illuminate\Testing\TestResponse
     */
    private function getJsonWithJwt(string $uri, User $user)
    {
        $token = app(JwtTokens::class)->issue($user);

        return $this->getJson($uri, ['Authorization' => 'Bearer ' . $token]);
    }

    /**
     * @return \Illuminate\Testing\TestResponse
     */
    private function postJsonWithJwt(string $uri, array $data, User $user)
    {
        $token = app(JwtTokens::class)->issue($user);

        return $this->postJson($uri, $data, ['Authorization' => 'Bearer ' . $token]);
    }

    /**
     * @return \Illuminate\Testing\TestResponse
     */
    private function patchJsonWithJwt(string $uri, array $data, User $user)
    {
        $token = app(JwtTokens::class)->issue($user);

        return $this->patchJson($uri, $data, ['Authorization' => 'Bearer ' . $token]);
    }
}
