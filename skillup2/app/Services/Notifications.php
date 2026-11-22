<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Уведомления (аналог backend/src/services/notifications.ts). Сбой уведомления не должен ломать действие
 * пользователя: ошибка пишется в лог и поглощается, как console.error в Node.
 */
final class Notifications
{
    /** Одному пользователю. */
    public function send(string $userId, string $type, string $title, ?string $body = null, ?string $link = null): void
    {
        $this->insert([$userId], $type, $title, $body, $link);
    }

    /** Нескольким пользователям одним пакетным запросом. @param list<string> $userIds */
    public function sendMany(array $userIds, string $type, string $title, ?string $body = null, ?string $link = null): void
    {
        $this->insert($userIds, $type, $title, $body, $link);
    }

    /** Всем записанным на курс, кроме $excludeUserId. */
    public function sendCourse(string $courseId, string $type, string $title, ?string $body = null, ?string $link = null, ?string $excludeUserId = null): void
    {
        try {
            $ids = DB::table('enrollments')->where('course_id', $courseId)
                ->when($excludeUserId, fn ($q) => $q->where('user_id', '!=', $excludeUserId))
                ->pluck('user_id')->all();
        } catch (Throwable $e) {
            Log::error('[notifications] sendCourse не удалась: '.$e->getMessage());

            return;
        }
        $this->insert($ids, $type, $title, $body, $link);
    }

    /** @param  list<string>  $userIds */
    private function insert(array $userIds, string $type, string $title, ?string $body, ?string $link): void
    {
        if ($userIds === []) {
            return;
        }
        try {
            $now = Carbon::now('UTC')->format('Y-m-d H:i:s.v');
            foreach (array_chunk($userIds, 500) as $chunk) {
                DB::table('notifications')->insert(array_map(fn ($id) => [
                    'id' => (string) \App\Support\Uuid7::make(),
                    'user_id' => $id,
                    'type' => $type,
                    'title' => mb_substr($title, 0, 255),
                    'body' => $body,
                    'link' => $link === null ? null : mb_substr($link, 0, 512),
                    'is_read' => false,
                    'created_at' => $now,
                ], $chunk));
            }
        } catch (Throwable $e) {
            Log::error('[notifications] отправка не удалась: '.$e->getMessage());
        }
    }
}
