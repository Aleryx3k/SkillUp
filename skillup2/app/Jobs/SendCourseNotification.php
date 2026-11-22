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
    /**
     * @readonly
     */
    public string $courseId;
    /**
     * @readonly
     */
    public string $type;
    /**
     * @readonly
     */
    public string $title;
    /**
     * @readonly
     */
    public ?string $body = null;
    /**
     * @readonly
     */
    public ?string $link = null;
    /**
     * @readonly
     */
    public ?string $excludeUserId = null;
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 1;

    public int $timeout = 600;

    public function __construct(string $courseId, string $type, string $title, ?string $body = null, ?string $link = null, ?string $excludeUserId = null)
    {
        $this->courseId = $courseId;
        $this->type = $type;
        $this->title = $title;
        $this->body = $body;
        $this->link = $link;
        $this->excludeUserId = $excludeUserId;
    }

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
