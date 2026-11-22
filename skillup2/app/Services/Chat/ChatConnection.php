<?php

namespace App\Services\Chat;

use Closure;

/**
 * Одно WebSocket-подключение к чату вебинара. Транспорт (Workerman или тестовая заглушка) передаёт функцию отправки,
 * поэтому логика хаба проверяется без сокетов.
 */
final class ChatConnection
{
    /**
     * @readonly
     */
    public string $id;
    /**
     * @var Closure(string):void
     * @readonly
     */
    private Closure $sink;
    /**
     * @var ?Closure():void
     * @readonly
     */
    private ?Closure $closer = null;
    public ?string $room = null;

    public ?string $name = null;

    public ?string $role = null;

    public ?string $userId = null;

    /** Ведущий этой комнаты: администратор, ведущий вебинара или владелец курса. */
    public bool $moderator = false;

    /** Режим подключения: 'chat' (боковой чат) или 'rtc' (встроенный WebRTC-эфир). */
    public string $kind = 'chat';

    /** Разрешена ли отправка собственного аудио/видео в WebRTC (ведущий или получивший слово). */
    public bool $canPublish = false;

    /** @var array{cam: bool, mic: bool, screen: bool, camStreamId?: ?string, screenStreamId?: ?string} */
    public array $media = ['cam' => false, 'mic' => false, 'screen' => false];

    public bool $closed = false;

    /** Моменты последних кадров и входов этого подключения (лимит частоты не зависит от выбранной идентичности). */
    public array $frames = [];

    public array $rtcFrames = [];

    public array $joins = [];

    public array $messages = [];

    public float $openedAt = 0.0;

    /**
     * @param  Closure(string): void  $sink
     * @param  ?Closure(): void  $closer  закрывает сокет (транспорт); в тестах не нужен
     */
    public function __construct(string $id, Closure $sink, ?Closure $closer = null)
    {
        $this->id = $id;
        $this->sink = $sink;
        $this->closer = $closer;
    }

    public function disconnect(): void
    {
        if ($this->closer !== null) {
            ($this->closer)();
        }
    }

    /** Кадр в JSON. Рассылка кодирует его один раз и отдаёт всем получателям готовую строку (sendRaw). */
    public static function encode(array $payload): string
    {
        return json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    }

    public function send(array $payload): void
    {
        $this->sendRaw(self::encode($payload));
    }

    public function sendRaw(string $json): void
    {
        if (! $this->closed) {
            ($this->sink)($json);
        }
    }
}
