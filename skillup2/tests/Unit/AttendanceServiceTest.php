<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\User;
use App\Models\Webinar;
use App\Models\WebinarAttendance;
use App\Services\AttendanceService;
use App\Support\CourseAccess;
use App\Support\Passwords;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class AttendanceServiceTest extends TestCase
{
    use RefreshDatabase;

    private string $previousTz = 'UTC';

    protected function setUp(): void
    {
        parent::setUp();
        $this->previousTz = date_default_timezone_get();
        date_default_timezone_set('UTC');
        CourseAccess::flushCache();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        date_default_timezone_set($this->previousTz);
        parent::tearDown();
    }

    public function test_elapsed_returns_zero_outside_window(): void
    {
        $webinar = new Webinar();
        $webinar->start_time = Carbon::parse('2026-01-01 12:00:00');
        $webinar->end_time = Carbon::parse('2026-01-01 13:00:00');

        $attendance = new WebinarAttendance();
        $attendance->last_seen_at = Carbon::parse('2026-01-01 11:30:00');

        // Too early (more than 15 mins before)
        $now = Carbon::parse('2026-01-01 11:40:00');
        $this->assertSame(0, AttendanceService::elapsed($attendance, $now, $webinar));

        // Too late (more than 30 mins after end)
        $attendance->last_seen_at = Carbon::parse('2026-01-01 13:35:00');
        $nowAfter = Carbon::parse('2026-01-01 13:36:00');
        $this->assertSame(0, AttendanceService::elapsed($attendance, $nowAfter, $webinar));
    }

    public function test_elapsed_calculates_within_window_capped_at_heartbeat_cap(): void
    {
        $webinar = new Webinar();
        $webinar->start_time = Carbon::parse('2026-01-01 12:00:00');
        $webinar->end_time = Carbon::parse('2026-01-01 13:00:00');

        $attendance = new WebinarAttendance();
        $attendance->last_seen_at = Carbon::parse('2026-01-01 12:10:00');

        // 30 seconds difference
        $now = Carbon::parse('2026-01-01 12:10:30');
        $this->assertSame(30, AttendanceService::elapsed($attendance, $now, $webinar));

        // 300 seconds difference capped at HEARTBEAT_CAP_SEC (120)
        $now = Carbon::parse('2026-01-01 12:15:00');
        $this->assertSame(AttendanceService::HEARTBEAT_CAP_SEC, AttendanceService::elapsed($attendance, $now, $webinar));
    }

    public function test_record_heartbeat_creates_initial_record_and_caps_increment_at_120s(): void
    {
        [$webinar, , $student] = $this->seedWebinarContext();
        $service = new AttendanceService();

        Carbon::setTestNow(Carbon::parse('2026-05-01 12:00:00', 'UTC'));
        $join = $service->recordHeartbeat($webinar, $student, false);
        $this->assertFalse($join['isFull']);
        $this->assertSame(201, $join['status']);
        $this->assertSame(0, $join['durationSec']);
        $this->assertNotNull($join['attendanceId']);

        // Normal heartbeat (+45s)
        Carbon::setTestNow(Carbon::parse('2026-05-01 12:00:45', 'UTC'));
        $hb1 = $service->recordHeartbeat($webinar, $student, false);
        $this->assertFalse($hb1['isFull']);
        $this->assertSame(200, $hb1['status']);
        $this->assertSame(45, $hb1['durationSec']);
        $this->assertSame($join['attendanceId'], $hb1['attendanceId']);

        // Large gap (+300s) is capped at HEARTBEAT_CAP_SEC (120s)
        Carbon::setTestNow(Carbon::parse('2026-05-01 12:05:45', 'UTC'));
        $hb2 = $service->recordHeartbeat($webinar, $student, false);
        $this->assertSame(200, $hb2['status']);
        $this->assertSame(45 + AttendanceService::HEARTBEAT_CAP_SEC, $hb2['durationSec']);
    }

    public function test_record_heartbeat_rejoin_after_leave_resets_left_at_without_counting_away_time(): void
    {
        [$webinar, , $student] = $this->seedWebinarContext();
        $service = new AttendanceService();

        Carbon::setTestNow(Carbon::parse('2026-05-01 12:00:00', 'UTC'));
        $service->recordHeartbeat($webinar, $student, false);

        Carbon::setTestNow(Carbon::parse('2026-05-01 12:00:40', 'UTC'));
        $service->recordHeartbeat($webinar, $student, false);

        Carbon::setTestNow(Carbon::parse('2026-05-01 12:01:10', 'UTC'));
        $leave = $service->recordLeave($webinar, $student);
        $this->assertSame(70, $leave['durationSec']);

        $row = WebinarAttendance::query()->where('webinar_id', $webinar->id)->where('user_id', $student->id)->first();
        $this->assertNotNull($row);
        $this->assertNotNull($row->left_at);

        // Re-join 5 minutes later: away time must NOT be added when left_at !== null
        Carbon::setTestNow(Carbon::parse('2026-05-01 12:06:10', 'UTC'));
        $rejoin = $service->recordHeartbeat($webinar, $student, false);
        $this->assertSame(200, $rejoin['status']);
        $this->assertSame(70, $rejoin['durationSec']);

        $row->refresh();
        $this->assertNull($row->left_at);

        // Subsequent active heartbeat (+30s) adds normally
        Carbon::setTestNow(Carbon::parse('2026-05-01 12:06:40', 'UTC'));
        $hbAfter = $service->recordHeartbeat($webinar, $student, false);
        $this->assertSame(100, $hbAfter['durationSec']);
    }

    public function test_record_leave_increments_once_and_is_idempotent_on_repeated_calls(): void
    {
        [$webinar, , $student] = $this->seedWebinarContext();
        $service = new AttendanceService();

        // Null webinar / null user / no attendance row all return 0 safely
        $this->assertSame(['ok' => true, 'durationSec' => 0], $service->recordLeave(null, $student));
        $this->assertSame(['ok' => true, 'durationSec' => 0], $service->recordLeave($webinar, null));
        $this->assertSame(['ok' => true, 'durationSec' => 0], $service->recordLeave($webinar, $student));

        Carbon::setTestNow(Carbon::parse('2026-05-01 12:00:00', 'UTC'));
        $service->recordHeartbeat($webinar, $student, false);

        // First leave adds 50s and sets left_at
        Carbon::setTestNow(Carbon::parse('2026-05-01 12:00:50', 'UTC'));
        $firstLeave = $service->recordLeave($webinar, $student);
        $this->assertSame(['ok' => true, 'durationSec' => 50], $firstLeave);

        // Repeated calls after already leaving must NOT add extra seconds (+100s / +120s)
        Carbon::setTestNow(Carbon::parse('2026-05-01 12:02:30', 'UTC'));
        $secondLeave = $service->recordLeave($webinar, $student);
        $this->assertSame(['ok' => true, 'durationSec' => 50], $secondLeave);

        Carbon::setTestNow(Carbon::parse('2026-05-01 12:05:00', 'UTC'));
        $thirdLeave = $service->recordLeave($webinar, $student);
        $this->assertSame(['ok' => true, 'durationSec' => 50], $thirdLeave);

        $row = WebinarAttendance::query()->where('webinar_id', $webinar->id)->where('user_id', $student->id)->first();
        $this->assertSame(50, (int) $row->duration_sec);
    }

    /**
     * @return array{0: Webinar, 1: User, 2: User}
     */
    private function seedWebinarContext(): array
    {
        $teacher = (new User)->forceFill([
            'email' => 'att-teacher@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Преподаватель Вебинара',
            'role' => Role::TEACHER,
        ]);
        $teacher->save();

        $student = (new User)->forceFill([
            'email' => 'att-student@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Студент Вебинара',
            'role' => Role::STUDENT,
        ]);
        $student->save();

        $course = (new Course)->forceFill([
            'title' => 'Курс посещаемости',
            'teacher_id' => $teacher->id,
        ]);
        $course->save();

        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'title' => 'Тестовый вебинар',
            'room_name' => 'room-att-' . uniqid(),
            'start_time' => Carbon::parse('2026-05-01 12:00:00', 'UTC'),
            'end_time' => Carbon::parse('2026-05-01 13:00:00', 'UTC'),
        ]);
        $webinar->save();

        return [$webinar, $teacher, $student];
    }
}
