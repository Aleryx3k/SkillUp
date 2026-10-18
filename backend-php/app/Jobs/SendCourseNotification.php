<?php

namespace App\Jobs;

use App\Services\Notifications;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;

/**
 * Уведомление всем записанным на курс (новый вебинар, новое задание). Идёт в очереди: у курса бывают тысячи записанных,
 * и запрос преподавателя не должен ждать вставки десятков тысяч строк.
 */
class SendCourseNotification implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 1;

    public int $timeout = 600;

    public function __construct(
        public readonly string $courseId,
        public readonly string $type,
        public readonly string $title,
        public readonly ?string $body = null,
        public readonly ?string $link = null,
        public readonly ?string $excludeUserId = null,
    ) {}

    /** Воркер убит по времени или упал посреди вставки: рассылка могла дойти частично — это должно быть видно в логе. */
    public function failed(\Throwable $e): void
    {
        \Illuminate\Support\Facades\Log::error("[notifications] рассылка {$this->type} по курсу {$this->courseId} прервана: ".$e->getMessage());
    }

    public function handle(Notifications $notifications): void
    {
        $notifications->sendCourse($this->courseId, $this->type, $this->title, $this->body, $this->link, $this->excludeUserId);
    }
}
