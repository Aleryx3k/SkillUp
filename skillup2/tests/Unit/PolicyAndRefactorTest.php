<?php

namespace Tests\Unit;

use App\Http\Resources\WebinarPayload;
use App\Models\Assignment;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\User;
use App\Models\Webinar;
use App\Models\WebinarAttendance;
use App\Policies\AssignmentPolicy;
use App\Policies\CoursePolicy;
use App\Policies\LessonPolicy;
use App\Policies\WebinarPolicy;
use App\Support\CourseAccess;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class PolicyAndRefactorTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CourseAccess::flushCache();
    }

    protected function tearDown(): void
    {
        CourseAccess::flushCache();
        parent::tearDown();
    }

    public function test_policies_are_registered_in_auth_service_provider(): void
    {
        $this->assertInstanceOf(CoursePolicy::class, Gate::getPolicyFor(Course::class));
        $this->assertInstanceOf(LessonPolicy::class, Gate::getPolicyFor(Lesson::class));
        $this->assertInstanceOf(WebinarPolicy::class, Gate::getPolicyFor(Webinar::class));
        $this->assertInstanceOf(AssignmentPolicy::class, Gate::getPolicyFor(Assignment::class));
    }

    public function test_course_and_lesson_policies_across_roles(): void
    {
        [$admin, $owner, $otherTeacher, $enrolled, $outsider, $course, $lesson] = $this->seedHierarchy();

        // CoursePolicy
        $this->assertTrue($admin->can('create', Course::class));
        $this->assertTrue($owner->can('create', Course::class));
        $this->assertFalse($enrolled->can('create', Course::class));

        foreach (['view', 'update', 'delete', 'manage'] as $ability) {
            $this->assertTrue($admin->can($ability, $course));
            $this->assertTrue($owner->can($ability, $course));
            $this->assertFalse($otherTeacher->can($ability, $course));
            $this->assertFalse($outsider->can($ability, $course));
        }

        $this->assertTrue($enrolled->can('view', $course));
        foreach (['update', 'delete', 'manage'] as $ability) {
            $this->assertFalse($enrolled->can($ability, $course));
        }

        // LessonPolicy
        $this->assertTrue($admin->can('create', Lesson::class));
        $this->assertTrue($owner->can('create', [Lesson::class, $course]));
        $this->assertFalse($otherTeacher->can('create', [Lesson::class, $course]));
        $this->assertFalse($enrolled->can('create', [Lesson::class, $course]));

        foreach (['view', 'update', 'delete'] as $ability) {
            $this->assertTrue($admin->can($ability, $lesson));
            $this->assertTrue($owner->can($ability, $lesson));
            $this->assertFalse($otherTeacher->can($ability, $lesson));
            $this->assertFalse($outsider->can($ability, $lesson));
        }

        $this->assertTrue($enrolled->can('view', $lesson));
        $this->assertFalse($enrolled->can('update', $lesson));
        $this->assertFalse($enrolled->can('delete', $lesson));

        // Detached lesson without module/course fails closed safely
        $orphanLesson = new Lesson();
        $this->assertFalse($owner->can('view', $orphanLesson));
        $this->assertFalse($owner->can('update', $orphanLesson));
    }

    public function test_webinar_policy_across_roles_and_null_course_guard(): void
    {
        [$admin, $owner, $otherTeacher, $enrolled, $outsider, $course] = $this->seedHierarchy();
        $webinarHost = $this->makeUser(Role::TEACHER, 'pol-web-host');

        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $webinarHost->id,
            'title' => 'Вебинар Policy',
            'room_name' => 'room-pol-' . uniqid(),
            'start_time' => Carbon::now('UTC'),
            'end_time' => Carbon::now('UTC')->addHour(),
        ]);
        $webinar->save();

        // create
        $this->assertTrue($admin->can('create', Webinar::class));
        $this->assertTrue($owner->can('create', [Webinar::class, $course]));
        $this->assertFalse($otherTeacher->can('create', [Webinar::class, $course]));
        $this->assertFalse($enrolled->can('create', [Webinar::class, $course]));

        // view / attend / update / delete / manage
        foreach ([$admin, $owner, $webinarHost] as $manager) {
            foreach (['view', 'attend', 'update', 'delete', 'manage'] as $ability) {
                $this->assertTrue($manager->can($ability, $webinar));
            }
        }

        $this->assertTrue($enrolled->can('view', $webinar));
        $this->assertTrue($enrolled->can('attend', $webinar));
        $this->assertFalse($enrolled->can('manage', $webinar));
        $this->assertFalse($enrolled->can('update', $webinar));
        $this->assertFalse($enrolled->can('delete', $webinar));

        foreach (['view', 'attend', 'manage', 'update', 'delete'] as $ability) {
            $this->assertFalse($otherTeacher->can($ability, $webinar));
            $this->assertFalse($outsider->can($ability, $webinar));
        }

        // Null course_id guard
        $nullCourseWebinar = (new Webinar)->forceFill([
            'course_id' => null,
            'teacher_id' => $webinarHost->id,
        ]);
        $this->assertTrue($webinarHost->can('attend', $nullCourseWebinar));
        $this->assertFalse($outsider->can('attend', $nullCourseWebinar));
        $this->assertFalse($owner->can('manage', $nullCourseWebinar));
    }

    public function test_assignment_policy_across_roles(): void
    {
        [$admin, $owner, $otherTeacher, $enrolled, $outsider, $course, $lesson] = $this->seedHierarchy();

        $assignment = (new Assignment)->forceFill([
            'lesson_id' => $lesson->id,
            'title' => 'Задание Policy',
            'max_score' => 100,
        ]);
        $assignment->save();

        $this->assertTrue($admin->can('create', Assignment::class));
        $this->assertTrue($owner->can('create', [Assignment::class, $course]));
        $this->assertFalse($otherTeacher->can('create', [Assignment::class, $course]));
        $this->assertFalse($enrolled->can('create', [Assignment::class, $course]));

        foreach (['view', 'update', 'delete', 'grade'] as $ability) {
            $this->assertTrue($admin->can($ability, $assignment));
            $this->assertTrue($owner->can($ability, $assignment));
            $this->assertFalse($otherTeacher->can($ability, $assignment));
            $this->assertFalse($outsider->can($ability, $assignment));
        }

        $this->assertTrue($enrolled->can('view', $assignment));
        $this->assertTrue($enrolled->can('submit', $assignment));
        $this->assertFalse($enrolled->can('grade', $assignment));
        $this->assertFalse($enrolled->can('update', $assignment));
        $this->assertFalse($enrolled->can('delete', $assignment));

        // Unenrolled users (even owner/admin/outsider) cannot submit (R7)
        $this->assertFalse($outsider->can('submit', $assignment));
        $this->assertFalse($owner->can('submit', $assignment));
        $this->assertFalse($admin->can('submit', $assignment));
    }

    public function test_webinar_payload_preserves_camel_case_contract(): void
    {
        [, $owner, , $enrolled, , $course] = $this->seedHierarchy();

        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $owner->id,
            'title' => 'Прямой эфир',
            'room_name' => 'room-pay-' . uniqid(),
            'start_time' => Carbon::parse('2026-06-01 12:00:00', 'UTC'),
            'end_time' => Carbon::parse('2026-06-01 13:00:00', 'UTC'),
            'is_live' => true,
        ]);
        $webinar->save();
        $webinar->load(['course:id,title', 'teacher:id,full_name']);

        $detail = WebinarPayload::detail($webinar, 3, true);
        $this->assertSame('Прямой эфир', $detail['title']);
        $this->assertSame(['title' => $course->title], $detail['course']);
        $this->assertSame(['fullName' => $owner->full_name], $detail['teacher']);
        $this->assertSame(3, $detail['activeAttendees']);
        $this->assertSame(500, $detail['maxAttendees']);
        $this->assertTrue($detail['canModerate']);
        $this->assertNull($detail['recordingUrl']);

        $tokenPayload = WebinarPayload::token($webinar, 'jwt-abc', true);
        $this->assertSame('jwt-abc', $tokenPayload['token']);
        $this->assertSame($webinar->room_name, $tokenPayload['roomName']);
        $this->assertTrue($tokenPayload['isTeacher']);
        $this->assertTrue($tokenPayload['isLive']);

        $att = (new WebinarAttendance)->forceFill([
            'webinar_id' => $webinar->id,
            'user_id' => $enrolled->id,
            'joined_at' => Carbon::parse('2026-06-01 12:00:00', 'UTC'),
            'last_seen_at' => Carbon::parse('2026-06-01 12:10:00', 'UTC'),
            'duration_sec' => 600,
        ]);
        $att->setRelation('user', $enrolled);

        $report = WebinarPayload::report($webinar, new Collection([$att]), 5);
        $this->assertSame(5, $report['summary']['invited']);
        $this->assertSame(1, $report['summary']['totalParticipants']);
        $this->assertSame(1, $report['summary']['attendedCount']);
        $this->assertSame(600, $report['summary']['avgDurationSec']);
        $this->assertSame(600, $report['summary']['maxDurationSec']);
        $this->assertTrue($report['participants'][0]['attended']);
        $this->assertNull($report['participants'][0]['leftAt']);
    }

    public function test_refactored_form_requests_and_controllers_preserve_http_contract(): void
    {
        [, $owner, $otherTeacher, $enrolled, , $course, $lesson] = $this->seedHierarchy();

        $ownerHeaders = $this->authHeaders($owner);
        $otherHeaders = $this->authHeaders($otherTeacher);
        $studentHeaders = $this->authHeaders($enrolled);

        // WebinarStoreRequest: 400 on invalid title / invalid date range
        $this->postJson('/v1/webinars', [
            'courseId' => $course->id,
            'title' => '   ',
            'startTime' => '2026-06-01T12:00:00Z',
            'endTime' => '2026-06-01T13:00:00Z',
        ], $ownerHeaders)->assertStatus(400)->assertJsonStructure(['error']);

        $this->postJson('/v1/webinars', [
            'courseId' => $course->id,
            'title' => 'Вебинар',
            'startTime' => '2026-06-01T14:00:00Z',
            'endTime' => '2026-06-01T13:00:00Z',
        ], $ownerHeaders)->assertStatus(400)->assertJsonStructure(['error']);

        // Valid WebinarStoreRequest -> 200
        $createdWebinar = $this->postJson('/v1/webinars', [
            'courseId' => $course->id,
            'title' => '  Рефакторинг вебинар  ',
            'startTime' => '2026-06-01T12:00:00Z',
            'endTime' => '2026-06-01T13:00:00Z',
        ], $ownerHeaders)->assertStatus(200);
        $webinarId = $createdWebinar->json('id');
        $this->assertSame('Рефакторинг вебинар', $createdWebinar->json('title'));

        // WebinarUpdateRequest: 404 unknown, 403 non-owner, 400 string "true", 200 strict bool
        $this->postJson('/v1/webinars/00000000-0000-0000-0000-000000000000/live', ['isLive' => true], $ownerHeaders)
            ->assertStatus(404);
        $this->postJson('/v1/webinars/' . $webinarId . '/live', ['isLive' => true], $otherHeaders)
            ->assertStatus(403);
        $this->postJson('/v1/webinars/' . $webinarId . '/live', ['isLive' => 'true'], $ownerHeaders)
            ->assertStatus(400)
            ->assertJson(['error' => 'Поле isLive должно быть true или false']);
        $this->postJson('/v1/webinars/' . $webinarId . '/live', ['isLive' => true], $ownerHeaders)
            ->assertStatus(200)
            ->assertJson(['isLive' => true]);

        // AssignmentStoreRequest: 404 unknown lesson, 403 non-owner, 400 non-integer maxScore, 200 valid
        $this->postJson('/v1/lessons/00000000-0000-0000-0000-000000000000/assignments', ['title' => 'X'], $ownerHeaders)
            ->assertStatus(404);
        $this->postJson('/v1/lessons/' . $lesson->id . '/assignments', ['title' => 'X'], $otherHeaders)
            ->assertStatus(403);
        $this->postJson('/v1/lessons/' . $lesson->id . '/assignments', [
            'title' => 'ДЗ',
            'maxScore' => 12.5,
        ], $ownerHeaders)->assertStatus(400)->assertJsonStructure(['error']);

        $assignmentId = $this->postJson('/v1/lessons/' . $lesson->id . '/assignments', [
            'title' => '  ДЗ с FormRequest  ',
            'maxScore' => 50,
            'dueDate' => '2026-12-01T10:00:00Z',
        ], $ownerHeaders)->assertStatus(200)->json('id');

        // Student submits & owner grades via AssignmentGradeRequest
        $submissionId = $this->postJson('/v1/assignments/' . $assignmentId . '/submit', [
            'content' => 'Готово',
        ], $studentHeaders)->assertStatus(200)->json('id');

        $this->postJson('/v1/submissions/' . $submissionId . '/grade', ['score' => 40], $otherHeaders)
            ->assertStatus(403);
        $this->postJson('/v1/submissions/' . $submissionId . '/grade', ['score' => 40, 'feedback' => ['bad']], $ownerHeaders)
            ->assertStatus(400);
        $this->postJson('/v1/submissions/' . $submissionId . '/grade', ['score' => 999, 'feedback' => 'Отлично'], $ownerHeaders)
            ->assertStatus(200)
            ->assertJsonFragment(['status' => 'GRADED', 'score' => 50, 'feedback' => 'Отлично']);
    }

    /**
     * @return array{0: User, 1: User, 2: User, 3: User, 4: User, 5: Course, 6: Lesson}
     */
    private function seedHierarchy(): array
    {
        $admin = $this->makeUser(Role::ADMIN, 'pol-admin');
        $owner = $this->makeUser(Role::TEACHER, 'pol-owner');
        $otherTeacher = $this->makeUser(Role::TEACHER, 'pol-other');
        $enrolled = $this->makeUser(Role::STUDENT, 'pol-enrolled');
        $outsider = $this->makeUser(Role::STUDENT, 'pol-outsider');

        $course = (new Course)->forceFill(['title' => 'Курс Политик', 'teacher_id' => $owner->id]);
        $course->save();

        (new Enrollment)->forceFill(['user_id' => $enrolled->id, 'course_id' => $course->id])->save();

        /** @var Module $module */
        $module = $course->modules()->create(['title' => 'Модуль 1', 'order_num' => 1]);
        /** @var Lesson $lesson */
        $lesson = $module->lessons()->create(['title' => 'Урок 1', 'order_num' => 1]);

        return [$admin, $owner, $otherTeacher, $enrolled, $outsider, $course, $lesson];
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
     * @return array<string, string>
     */
    private function authHeaders(User $user): array
    {
        return ['Authorization' => 'Bearer ' . app(JwtTokens::class)->issue($user)];
    }
}
