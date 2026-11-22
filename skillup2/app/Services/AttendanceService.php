<?php

namespace App\Services;

use App\Models\User;
use App\Models\Webinar;
use App\Models\WebinarAttendance;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Учёт присутствия участников на вебинарах (heartbeat и выход).
 */
class AttendanceService
{
    public const MAX_ATTENDEES = 500;
    public const HEARTBEAT_CAP_SEC = 120;
    public const ACTIVE_WINDOW_SEC = 180;
    public const WINDOW_BEFORE_SEC = 900;
    public const WINDOW_AFTER_SEC = 1800;

    /**
     * @return array{isFull: bool, attendanceId: ?string, durationSec: int, status: int}
     */
    public function recordHeartbeat(Webinar $webinar, User $user, bool $isPrivileged): array
    {
        return DB::transaction(function () use ($webinar, $user, $isPrivileged) {
            Webinar::query()->whereKey($webinar->id)->lockForUpdate()->first();
            $now = Carbon::now('UTC');
            $existing = WebinarAttendance::query()
                ->where('webinar_id', $webinar->id)
                ->where('user_id', $user->id)
                ->orderBy('joined_at')
                ->first();

            if ($existing === null && ! $isPrivileged) {
                $active = WebinarAttendance::query()
                    ->where('webinar_id', $webinar->id)
                    ->where('user_id', '!=', $user->id)
                    ->whereNull('left_at')
                    ->where('last_seen_at', '>=', $now->copy()->subSeconds(self::ACTIVE_WINDOW_SEC))
                    ->count();

                if ($active >= self::MAX_ATTENDEES) {
                    return [
                        'isFull' => true,
                        'attendanceId' => null,
                        'durationSec' => 0,
                        'status' => 409,
                    ];
                }
            }

            if ($existing !== null) {
                $existing->forceFill([
                    'duration_sec' => $existing->duration_sec + ($existing->left_at === null ? self::elapsed($existing, $now, $webinar) : 0),
                    'last_seen_at' => $now,
                    'left_at' => null,
                ])->save();

                return [
                    'isFull' => false,
                    'attendanceId' => $existing->id,
                    'durationSec' => (int) $existing->duration_sec,
                    'status' => 200,
                ];
            }

            $created = (new WebinarAttendance)->forceFill([
                'webinar_id' => $webinar->id,
                'user_id' => $user->id,
                'joined_at' => $now,
                'last_seen_at' => $now,
            ]);
            $created->save();

            return [
                'isFull' => false,
                'attendanceId' => $created->id,
                'durationSec' => 0,
                'status' => 201,
            ];
        });
    }

    /**
     * @return array{ok: bool, durationSec: int}
     */
    public function recordLeave(?Webinar $webinar, ?User $user): array
    {
        if ($webinar === null || $user === null) {
            return ['ok' => true, 'durationSec' => 0];
        }

        $existing = WebinarAttendance::query()
            ->where('webinar_id', $webinar->id)
            ->where('user_id', $user->id)
            ->orderBy('joined_at')
            ->first();

        if ($existing === null) {
            return ['ok' => true, 'durationSec' => 0];
        }

        $now = Carbon::now('UTC');
        if ($existing->left_at === null) {
            $existing->forceFill([
                'duration_sec' => $existing->duration_sec + self::elapsed($existing, $now, $webinar),
                'last_seen_at' => $now,
                'left_at' => $now,
            ])->save();
        }

        return ['ok' => true, 'durationSec' => (int) $existing->duration_sec];
    }

    /**
     * Время на связи с прошлого сигнала: не больше 120 с за шаг и только внутри окна вебинара.
     */
    public static function elapsed(WebinarAttendance $a, Carbon $now, Webinar $webinar): int
    {
        $from = Carbon::instance($webinar->start_time)->subSeconds(self::WINDOW_BEFORE_SEC);
        $to = Carbon::instance($webinar->end_time)->addSeconds(self::WINDOW_AFTER_SEC);
        $start = $a->last_seen_at->greaterThan($from) ? $a->last_seen_at : $from;
        $end = $now->lessThan($to) ? $now : $to;

        return min(max(0, (int) $start->diffInSeconds($end, false)), self::HEARTBEAT_CAP_SEC);
    }
}
