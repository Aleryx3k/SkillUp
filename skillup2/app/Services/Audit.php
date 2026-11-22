<?php

namespace App\Services;

use App\Models\ApiDate;
use App\Models\AuditLog;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Журнал безопасности (аналог backend/src/services/audit.ts).
 * Ошибка записи не должна ломать действие пользователя: она уходит в лог, как console.error в Node.
 */
final class Audit
{
    public function log(?string $userId, string $actor, string $action): void
    {
        try {
            (new AuditLog)->forceFill(['user_id' => $userId, 'actor' => $actor, 'action' => $action])->save();
        } catch (Throwable $e) {
            Log::error('[audit] запись не удалась: '.$e->getMessage());
        }
    }

    /**
     * Последние записи, новые первыми: {id, actor, userId, action, at, time}.
     * time — «ЧЧ:ММ» в часовом поясе отображения (в Node — пояс процесса, здесь он задан явно).
     *
     * @return list<array{id: string, actor: string, userId: ?string, action: string, at: string, time: string}>
     */
    public function recent(int $limit = 30): array
    {
        $limit = max(1, min(100, $limit));
        $zone = (string) config('skillup.display_timezone');

        return AuditLog::query()->orderByDesc('created_at')->orderByDesc('id')->limit($limit)->get()
            ->map(fn (AuditLog $row) => [
                'id' => $row->id,
                'actor' => $row->actor,
                'userId' => $row->user_id,
                'action' => $row->action,
                'at' => ApiDate::format($row->created_at),
                'time' => $row->created_at->copy()->setTimezone($zone)->format('H:i'),
            ])->all();
    }
}
