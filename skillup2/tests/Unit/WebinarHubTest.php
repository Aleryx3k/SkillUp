<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use App\Models\Webinar;
use App\Services\Chat\ChatConnection;
use App\Services\Chat\WebinarHub;
use App\Support\CourseAccess;
use App\Support\JwtTokens;
use App\Support\Passwords;
use App\Support\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class WebinarHubTest extends TestCase
{
    use RefreshDatabase;

    private float $now = 1000.0;

    protected function setUp(): void
    {
        parent::setUp();
        CourseAccess::flushCache();
        $this->now = 1000.0;
    }

    public function test_join_validates_room_token_and_course_enrollment(): void
    {
        [$hub, $tokens, $room, $teacher, $student, $outsider] = $this->makeHubFixture();

        // Unknown room
        $s1 = [];
        $c1 = $hub->connect(function (string $raw) use (&$s1) {
            $s1[] = json_decode($raw, true);
        });
        $hub->onMessage($c1, json_encode(['type' => 'join', 'room' => 'non-existent-room', 'name' => 'Guest']));
        $this->assertSame('error', $s1[0]['type']);
        $this->assertStringContainsString('Комната не найдена', $s1[0]['text']);

        // Invalid token and 2FA pending token are rejected (never downgraded to guest)
        $s2 = [];
        $c2 = $hub->connect(function (string $raw) use (&$s2) {
            $s2[] = json_decode($raw, true);
        });
        $hub->onMessage($c2, json_encode(['type' => 'join', 'room' => $room, 'token' => 'bad.jwt.token']));
        $this->assertSame('error', $s2[0]['type']);
        $this->assertNull($c2->room);

        $s2b = [];
        $c2b = $hub->connect(function (string $raw) use (&$s2b) {
            $s2b[] = json_decode($raw, true);
        });
        $hub->onMessage($c2b, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issuePending($student)]));
        $this->assertSame('error', $s2b[0]['type']);
        $this->assertNull($c2b->room);

        // Non-enrolled student is denied
        $s3 = [];
        $c3 = $hub->connect(function (string $raw) use (&$s3) {
            $s3[] = json_decode($raw, true);
        });
        $hub->onMessage($c3, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($outsider)]));
        $this->assertSame('error', $s3[0]['type']);
        $this->assertStringContainsString('Нет доступа', $s3[0]['text']);
        $this->assertNull($c3->room);

        // Teacher & enrolled student join successfully and receive presence + roster
        $tFrames = [];
        $tConn = $hub->connect(function (string $raw) use (&$tFrames) {
            $tFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($tConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($teacher)]));
        $this->assertSame($room, $tConn->room);
        $this->assertTrue($tConn->moderator);
        $this->assertTrue($tConn->canPublish);
        $this->assertSame('presence', $tFrames[0]['type']);
        $this->assertSame(1, $tFrames[0]['count']);
        $this->assertSame('roster', $tFrames[1]['type']);
        $this->assertSame(1, $tFrames[1]['online']);

        $stFrames = [];
        $stConn = $hub->connect(function (string $raw) use (&$stFrames) {
            $stFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($stConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($student)]));
        $this->assertSame($room, $stConn->room);
        $this->assertFalse($stConn->moderator);
        $this->assertFalse($stConn->canPublish);

        // Teacher received updated presence with count=2
        $lastTeacherFrame = end($tFrames);
        $this->assertSame('presence', $lastTeacherFrame['type']);
        $this->assertSame(2, $lastTeacherFrame['count']);

        // Closing student connection updates presence back to 1
        $hub->close($stConn);
        $afterLeave = end($tFrames);
        $this->assertSame('presence', $afterLeave['type']);
        $this->assertSame(1, $afterLeave['count']);
    }

    public function test_chat_broadcast_guest_readonly_and_flood_rate_limiting(): void
    {
        [$hub, $tokens, $room, $teacher, $student] = $this->makeHubFixture();

        $tFrames = [];
        $tConn = $hub->connect(function (string $raw) use (&$tFrames) {
            $tFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($tConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($teacher)]));

        $stFrames = [];
        $stConn = $hub->connect(function (string $raw) use (&$stFrames) {
            $stFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($stConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($student)]));

        $gFrames = [];
        $gConn = $hub->connect(function (string $raw) use (&$gFrames) {
            $gFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($gConn, json_encode(['type' => 'join', 'room' => $room, 'name' => 'Наблюдатель']));
        $this->assertSame($room, $gConn->room);

        // Guest cannot send chat messages
        $gFrames = [];
        $hub->onMessage($gConn, json_encode(['type' => 'message', 'room' => $room, 'text' => 'Привет от гостя']));
        $this->assertSame('error', $gFrames[0]['type']);
        $this->assertStringContainsString('Гости только читают', $gFrames[0]['text']);

        // Enrolled student sends RATE_LIMIT (6) messages -> all delivered & persisted
        $tFrames = [];
        for ($i = 1; $i <= WebinarHub::RATE_LIMIT; $i++) {
            $hub->onMessage($stConn, json_encode(['type' => 'message', 'room' => $room, 'text' => "Msg {$i}"]));
        }
        $chatMsgs = array_values(array_filter($tFrames, fn ($f) => $f['type'] === 'chat'));
        $this->assertCount(WebinarHub::RATE_LIMIT, $chatMsgs);
        $this->assertSame('Msg 1', $chatMsgs[0]['text']);
        $this->assertSame(WebinarHub::RATE_LIMIT, DB::table('webinar_messages')->count());

        // 7th message within RATE_WINDOW_SEC is rate-limited
        $stFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'message', 'room' => $room, 'text' => 'Flood!']));
        $this->assertSame('error', $stFrames[0]['type']);
        $this->assertStringContainsString('Слишком часто', $stFrames[0]['text']);

        // Reconnecting with a new socket for the same user does NOT reset user rate limit
        $stFrames2 = [];
        $stConn2 = $hub->connect(function (string $raw) use (&$stFrames2) {
            $stFrames2[] = json_decode($raw, true);
        });
        $hub->onMessage($stConn2, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($student)]));
        $stFrames2 = [];
        $hub->onMessage($stConn2, json_encode(['type' => 'message', 'room' => $room, 'text' => 'Still flooding']));
        $this->assertSame('error', $stFrames2[0]['type']);

        // Advancing virtual clock past RATE_WINDOW_SEC (10s) allows sending again
        $this->now += WebinarHub::RATE_WINDOW_SEC + 1;
        $tFrames = [];
        $hub->onMessage($stConn2, json_encode(['type' => 'message', 'room' => $room, 'text' => 'After cooldown']));
        $afterMsgs = array_values(array_filter($tFrames, fn ($f) => $f['type'] === 'chat'));
        $this->assertCount(1, $afterMsgs);
        $this->assertSame('After cooldown', $afterMsgs[0]['text']);
    }

    public function test_moderation_mute_unmute_ban_unban_and_delete(): void
    {
        [$hub, $tokens, $room, $teacher, $student] = $this->makeHubFixture();

        $tFrames = [];
        $tConn = $hub->connect(function (string $raw) use (&$tFrames) {
            $tFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($tConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($teacher)]));

        $stFrames = [];
        $stConn = $hub->connect(function (string $raw) use (&$stFrames) {
            $stFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($stConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($student)]));

        // Student cannot moderate
        $stFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $teacher->id]));
        $this->assertSame('error', $stFrames[0]['type']);
        $this->assertStringContainsString('Нет прав модератора', $stFrames[0]['text']);

        // Moderator cannot mute another moderator/teacher
        $tFrames = [];
        $hub->onMessage($tConn, json_encode(['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $teacher->id]));
        $this->assertSame('error', $tFrames[0]['type']);
        $this->assertStringContainsString('нельзя приглушить', $tFrames[0]['text']);

        // Mute student -> student gets error on chat
        $hub->onMessage($tConn, json_encode(['type' => 'mod', 'room' => $room, 'action' => 'mute', 'target' => $student->id]));
        $stFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'message', 'room' => $room, 'text' => 'Muted attempt']));
        $this->assertSame('error', $stFrames[0]['type']);
        $this->assertStringContainsString('приглушены', $stFrames[0]['text']);

        // Unmute student -> student can chat again
        $hub->onMessage($tConn, json_encode(['type' => 'mod', 'room' => $room, 'action' => 'unmute', 'target' => $student->id]));
        $tFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'message', 'room' => $room, 'text' => 'Unmuted message']));
        $chatMsg = current(array_filter($tFrames, fn ($f) => $f['type'] === 'chat'));
        $this->assertNotFalse($chatMsg);
        $savedMsgId = $chatMsg['id'];
        $this->assertNotNull($savedMsgId);

        // Moderator deletes message -> DB deleted_at set and mod delete broadcast
        $tFrames = [];
        $hub->onMessage($tConn, json_encode(['type' => 'mod', 'room' => $room, 'action' => 'delete', 'messageId' => $savedMsgId]));
        $delEvent = current(array_filter($tFrames, fn ($f) => $f['type'] === 'mod' && $f['action'] === 'delete'));
        $this->assertNotFalse($delEvent);
        $this->assertNotNull(DB::table('webinar_messages')->where('id', $savedMsgId)->value('deleted_at'));

        // Ban student -> kicked from room, persisted in DB, cannot rejoin until unbanned
        $hub->onMessage($tConn, json_encode(['type' => 'mod', 'room' => $room, 'action' => 'ban', 'target' => $student->id]));
        $this->assertNull($stConn->room);
        $this->assertSame(1, DB::table('webinar_chat_flags')->where('kind', 'ban')->where('target', $student->id)->count());

        $rejoinFrames = [];
        $rejoinConn = $hub->connect(function (string $raw) use (&$rejoinFrames) {
            $rejoinFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($rejoinConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($student)]));
        $this->assertSame('error', $rejoinFrames[0]['type']);
        $this->assertStringContainsString('отключены', $rejoinFrames[0]['text']);
        $this->assertNull($rejoinConn->room);

        // Unban student -> can rejoin
        $hub->onMessage($tConn, json_encode(['type' => 'mod', 'room' => $room, 'action' => 'unban', 'target' => $student->id]));
        $rejoinFrames = [];
        $hub->onMessage($rejoinConn, json_encode(['type' => 'join', 'room' => $room, 'token' => $tokens->issue($student)]));
        $this->assertSame($room, $rejoinConn->room);
    }

    public function test_webrtc_signaling_and_floor_speaker_control(): void
    {
        [$hub, $tokens, $room, $teacher, $student] = $this->makeHubFixture();

        // Guest cannot join RTC mode
        $gFrames = [];
        $gConn = $hub->connect(function (string $raw) use (&$gFrames) {
            $gFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($gConn, json_encode(['type' => 'join', 'room' => $room, 'kind' => 'rtc', 'name' => 'Guest']));
        $this->assertSame('error', $gFrames[0]['type']);

        // Teacher and student join RTC
        $tFrames = [];
        $tConn = $hub->connect(function (string $raw) use (&$tFrames) {
            $tFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($tConn, json_encode(['type' => 'join', 'room' => $room, 'kind' => 'rtc', 'token' => $tokens->issue($teacher)]));
        $this->assertSame('rtc-welcome', $tFrames[0]['type']);
        $this->assertTrue($tFrames[0]['moderator']);
        $this->assertTrue($tFrames[0]['canPublish']);

        $stFrames = [];
        $stConn = $hub->connect(function (string $raw) use (&$stFrames) {
            $stFrames[] = json_decode($raw, true);
        });
        $hub->onMessage($stConn, json_encode(['type' => 'join', 'room' => $room, 'kind' => 'rtc', 'token' => $tokens->issue($student)]));
        $this->assertSame('rtc-welcome', $stFrames[0]['type']);
        $this->assertFalse($stFrames[0]['canPublish']);
        $this->assertCount(1, $stFrames[0]['peers']);

        // Teacher got rtc-peer-joined
        $joined = end($tFrames);
        $this->assertSame('rtc-peer-joined', $joined['type']);
        $this->assertSame($stConn->id, $joined['peer']['peerId']);

        // Student raises hand; student cannot grant floor to self
        $tFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'hand', 'room' => $room, 'raised' => true]));
        $handEvent = current(array_filter($tFrames, fn ($f) => $f['type'] === 'hand'));
        $this->assertNotFalse($handEvent);
        $this->assertTrue($handEvent['raised']);

        $stFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'floor', 'room' => $room, 'target' => $student->id, 'grant' => true]));
        $this->assertSame('error', $stFrames[0]['type']);

        // Without floor, student rtc-media forces cam/mic/screen = false
        $tFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'rtc-media', 'room' => $room, 'cam' => true, 'mic' => true]));
        $mediaDenied = current(array_filter($tFrames, fn ($f) => $f['type'] === 'rtc-media'));
        $this->assertFalse($mediaDenied['canPublish']);
        $this->assertFalse($mediaDenied['media']['cam']);
        $this->assertFalse($mediaDenied['media']['mic']);

        // Teacher grants floor -> student canPublish becomes true, speakers includes student
        $stFrames = [];
        $hub->onMessage($tConn, json_encode(['type' => 'floor', 'room' => $room, 'target' => $student->id, 'grant' => true]));
        $this->assertTrue($stConn->canPublish);
        $floorEvent = current(array_filter($stFrames, fn ($f) => $f['type'] === 'floor'));
        $this->assertTrue($floorEvent['granted']);
        $this->assertContains($student->id, $floorEvent['speakers']);

        // Now student can update rtc-media and relay rtc-offer / rtc-answer / rtc-ice
        $tFrames = [];
        $hub->onMessage($stConn, json_encode(['type' => 'rtc-media', 'room' => $room, 'cam' => true, 'mic' => true, 'camStreamId' => 'cam-1']));
        $mediaOk = current(array_filter($tFrames, fn ($f) => $f['type'] === 'rtc-media'));
        $this->assertTrue($mediaOk['canPublish']);
        $this->assertTrue($mediaOk['media']['cam']);
        $this->assertSame('cam-1', $mediaOk['media']['camStreamId']);

        $tFrames = [];
        $hub->onMessage($stConn, json_encode([
            'type' => 'rtc-offer',
            'room' => $room,
            'to' => $tConn->id,
            'sdp' => ['type' => 'offer', 'sdp' => 'v=0 offer-sdp'],
        ]));
        $this->assertSame('rtc-offer', $tFrames[0]['type']);
        $this->assertSame($stConn->id, $tFrames[0]['from']);
        $this->assertSame('v=0 offer-sdp', $tFrames[0]['sdp']['sdp']);

        $stFrames = [];
        $hub->onMessage($tConn, json_encode([
            'type' => 'rtc-answer',
            'room' => $room,
            'to' => $stConn->id,
            'sdp' => ['type' => 'answer', 'sdp' => 'v=0 answer-sdp'],
        ]));
        $this->assertSame('rtc-answer', $stFrames[0]['type']);
        $this->assertSame('v=0 answer-sdp', $stFrames[0]['sdp']['sdp']);

        $tFrames = [];
        $hub->onMessage($stConn, json_encode([
            'type' => 'rtc-ice',
            'room' => $room,
            'to' => $tConn->id,
            'candidate' => ['candidate' => 'candidate:1 1 UDP 2122 127.0.0.1 5000 typ host', 'sdpMid' => '0', 'sdpMLineIndex' => 0],
        ]));
        $this->assertSame('rtc-ice', $tFrames[0]['type']);
        $this->assertSame('0', $tFrames[0]['candidate']['sdpMid']);

        // Revoking floor resets canPublish and media
        $hub->onMessage($tConn, json_encode(['type' => 'floor', 'room' => $room, 'target' => $student->id, 'grant' => false]));
        $this->assertFalse($stConn->canPublish);
        $this->assertFalse($stConn->media['cam']);

        // Close RTC peer notifies remaining peer
        $tFrames = [];
        $hub->close($stConn);
        $this->assertSame('rtc-peer-left', $tFrames[0]['type']);
        $this->assertSame($stConn->id, $tFrames[0]['peerId']);
    }

    /**
     * @return array{0: WebinarHub, 1: JwtTokens, 2: string, 3: User, 4: User, 5: User}
     */
    private function makeHubFixture(): array
    {
        $tokens = app(JwtTokens::class);
        $hub = new WebinarHub($tokens, function (): float {
            return $this->now;
        });

        $teacher = (new User)->forceFill([
            'email' => 'hub-teacher-' . uniqid() . '@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Ведущий Вебинара',
            'role' => Role::TEACHER,
        ]);
        $teacher->save();

        $student = (new User)->forceFill([
            'email' => 'hub-student-' . uniqid() . '@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Записанный Студент',
            'role' => Role::STUDENT,
        ]);
        $student->save();

        $outsider = (new User)->forceFill([
            'email' => 'hub-outsider-' . uniqid() . '@skillup.ru',
            'password_hash' => Passwords::hash('password123'),
            'full_name' => 'Чужой Студент',
            'role' => Role::STUDENT,
        ]);
        $outsider->save();

        $course = (new Course)->forceFill([
            'title' => 'Курс WebRTC',
            'teacher_id' => $teacher->id,
        ]);
        $course->save();

        $enrollment = (new Enrollment)->forceFill([
            'user_id' => $student->id,
            'course_id' => $course->id,
        ]);
        $enrollment->save();

        $room = 'room-hub-' . uniqid();
        $webinar = (new Webinar)->forceFill([
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'title' => 'Эфир',
            'room_name' => $room,
            'start_time' => Carbon::now('UTC'),
            'end_time' => Carbon::now('UTC')->addHour(),
        ]);
        $webinar->save();

        return [$hub, $tokens, $room, $teacher, $student, $outsider];
    }
}
