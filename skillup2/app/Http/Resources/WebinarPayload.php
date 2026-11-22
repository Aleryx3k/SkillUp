<?php

namespace App\Http\Resources;

use App\Models\ApiDate;
use App\Models\Webinar;
use App\Models\WebinarAttendance;
use App\Services\AttendanceService;
use App\Services\FileLinks;
use App\Services\FileStorage;
use App\Support\Camel;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Формы ответов по вебинарам (backend/src/routes/webinars.ts) в camelCase формате Prisma.
 */
final class WebinarPayload
{
    public static function summary(Webinar $webinar): array
    {
        return Camel::keys($webinar->toArray());
    }

    /** Вебинар с вложенными course {title} и teacher {fullName}. */
    public static function withRelations(Webinar $webinar): array
    {
        $data = Camel::keys($webinar->toArray());
        $data['course'] = ['title' => $webinar->course !== null ? $webinar->course->title : null];
        $data['teacher'] = ['fullName' => $webinar->teacher !== null ? $webinar->teacher->full_name : null];

        return $data;
    }

    public static function detail(Webinar $webinar, int $activeAttendees, bool $canModerate): array
    {
        return self::withRelations($webinar) + [
            'recordingUrl' => self::recordingUrl($webinar),
            'activeAttendees' => $activeAttendees,
            'maxAttendees' => AttendanceService::MAX_ATTENDEES,
            'canModerate' => $canModerate,
        ];
    }

    public static function token(Webinar $webinar, string $jwt, bool $privileged): array
    {
        return [
            'token' => $jwt,
            'roomName' => $webinar->room_name,
            'domain' => (string) config('skillup.jitsi.domain'),
            'isTeacher' => $privileged,
            'recordingUrl' => self::recordingUrl($webinar),
            'isLive' => (bool) $webinar->is_live,
        ];
    }

    public static function report(Webinar $webinar, Collection $rows, int $invited): array
    {
        $participants = $rows->map(fn (WebinarAttendance $r) => [
            'userId' => $r->user_id,
            'fullName' => $r->user->full_name,
            'email' => $r->user->email,
            'role' => $r->user->role,
            'joinedAt' => ApiDate::format($r->joined_at),
            'leftAt' => $r->left_at ? ApiDate::format($r->left_at) : null,
            'durationSec' => $r->duration_sec,
            'attended' => $r->duration_sec > 0,
        ])->all();
        $durations = array_column($participants, 'durationSec');
        $total = count($participants);
        $sum = array_sum($durations);

        return [
            'webinar' => [
                'id' => $webinar->id,
                'title' => $webinar->title,
                'startTime' => ApiDate::format($webinar->start_time),
                'endTime' => ApiDate::format($webinar->end_time),
                'isLive' => (bool) $webinar->is_live,
            ],
            'summary' => [
                'invited' => $invited,
                'totalParticipants' => $total,
                'attendedCount' => count(array_filter($participants, fn ($p) => $p['attended'])),
                'avgDurationSec' => $total ? (int) round($sum / $total) : 0,
                'maxDurationSec' => $durations ? max($durations) : 0,
                'totalHours' => round($sum / 3600 * 10) / 10,
            ],
            'participants' => $participants,
        ];
    }

    public static function messages(Collection $rows): array
    {
        return $rows->map(fn ($m) => [
            'id' => $m->id,
            'from' => $m->author_name,
            'role' => $m->role,
            'text' => $m->deleted_at ? null : $m->text,
            'at' => ApiDate::format(Carbon::parse($m->created_at, 'UTC')),
            'deleted' => $m->deleted_at !== null,
        ])->all();
    }

    public static function recordingUrl(Webinar $webinar): ?string
    {
        return $webinar->recording_s3_key ? FileLinks::sign(FileStorage::url($webinar->recording_s3_key)) : null;
    }
}
