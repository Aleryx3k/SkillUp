<?php

namespace Tests\Unit;

use App\Http\Middleware\RequireRole;
use App\Models\Course;
use App\Models\User;
use App\Support\CourseAccess;
use App\Support\Role;
use Illuminate\Http\Request;
use Tests\TestCase;

class RoleTest extends TestCase
{
    public function test_role_constants_are_defined_correctly(): void
    {
        $this->assertSame('STUDENT', Role::STUDENT);
        $this->assertSame('TEACHER', Role::TEACHER);
        $this->assertSame('ADMIN', Role::ADMIN);
        $this->assertEquals(['STUDENT', 'TEACHER', 'ADMIN'], Role::ALL);
        $this->assertSame(Role::ALL, User::ROLES);
    }

    public function test_require_role_middleware_enforces_strict_role_matching(): void
    {
        $middleware = new RequireRole();
        $next = function (Request $req) {
            return response()->json(['ok' => true], 200);
        };

        // Unauthenticated request (user === null)
        $guestReq = Request::create('/v1/courses', 'POST');
        $guestReq->setUserResolver(function () {
            return null;
        });
        $this->assertSame(403, $middleware->handle($guestReq, $next, Role::TEACHER, Role::ADMIN)->getStatusCode());

        // Student denied on TEACHER,ADMIN route
        $student = new User();
        $student->forceFill(['role' => Role::STUDENT]);
        $studentReq = Request::create('/v1/courses', 'POST');
        $studentReq->setUserResolver(function () use ($student) {
            return $student;
        });
        $this->assertSame(403, $middleware->handle($studentReq, $next, Role::TEACHER, Role::ADMIN)->getStatusCode());

        // Lowercase/unknown role string must be rejected strictly
        $lowercaseRole = new User();
        $lowercaseRole->forceFill(['role' => 'admin']);
        $lowerReq = Request::create('/v1/admin/users', 'GET');
        $lowerReq->setUserResolver(function () use ($lowercaseRole) {
            return $lowercaseRole;
        });
        $this->assertSame(403, $middleware->handle($lowerReq, $next, Role::ADMIN)->getStatusCode());

        // Teacher allowed on TEACHER,ADMIN route, denied on ADMIN-only route
        $teacher = new User();
        $teacher->forceFill(['role' => Role::TEACHER]);
        $teacherReq = Request::create('/v1/courses', 'POST');
        $teacherReq->setUserResolver(function () use ($teacher) {
            return $teacher;
        });
        $this->assertSame(200, $middleware->handle($teacherReq, $next, Role::TEACHER, Role::ADMIN)->getStatusCode());
        $this->assertSame(403, $middleware->handle($teacherReq, $next, Role::ADMIN)->getStatusCode());

        // Admin allowed on both
        $admin = new User();
        $admin->forceFill(['role' => Role::ADMIN]);
        $adminReq = Request::create('/v1/admin/users', 'GET');
        $adminReq->setUserResolver(function () use ($admin) {
            return $admin;
        });
        $this->assertSame(200, $middleware->handle($adminReq, $next, Role::TEACHER, Role::ADMIN)->getStatusCode());
        $this->assertSame(200, $middleware->handle($adminReq, $next, Role::ADMIN)->getStatusCode());
    }

    public function test_course_access_can_manage_respects_ownership_and_admin_role(): void
    {
        $owner = new User();
        $owner->forceFill(['id' => 'teacher-1', 'role' => Role::TEACHER]);

        $otherTeacher = new User();
        $otherTeacher->forceFill(['id' => 'teacher-2', 'role' => Role::TEACHER]);

        $student = new User();
        $student->forceFill(['id' => 'student-1', 'role' => Role::STUDENT]);

        $admin = new User();
        $admin->forceFill(['id' => 'admin-1', 'role' => Role::ADMIN]);

        $course = new Course();
        $course->forceFill(['id' => 'course-1', 'teacher_id' => 'teacher-1']);

        $this->assertTrue(CourseAccess::canManage($owner, $course));
        $this->assertFalse(CourseAccess::canManage($otherTeacher, $course));
        $this->assertFalse(CourseAccess::canManage($student, $course));
        $this->assertTrue(CourseAccess::canManage($admin, $course));
    }
}
