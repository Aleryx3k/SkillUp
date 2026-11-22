<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * День активности студента — основа «серии» (аналог Xp.markToday в backend/src/services/xp.ts).
 * День — календарная дата в часовом поясе отображения (в Node — локальная дата сервера).
 */
final class Activity
{
    public function markToday(string $userId): void
    {
        // insertOrIgnore по уникальному (user_id, day): повторный вход в тот же день ничего не меняет,
        // а две одновременные отметки не падают на дубликате (в Node upsert не был атомарным).
        DB::table('activity_days')->insertOrIgnore([
            'id' => (string) \App\Support\Uuid7::make(),
            'user_id' => $userId,
            'day' => self::today(),
            'created_at' => Carbon::now('UTC')->format('Y-m-d H:i:s.v'),
        ]);
    }

    public static function today(): string
    {
        return Carbon::now((string) config('skillup.display_timezone'))->format('Y-m-d');
    }
}
