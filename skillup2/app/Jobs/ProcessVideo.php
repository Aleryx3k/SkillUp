<?php

namespace App\Jobs;

use App\Services\FileStorage;
use App\Services\VideoException;
use App\Services\VideoPipeline;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Throwable;

/**
 * Обработка загруженного видео: HLS с шифрованием AES-128 (или исходный формат без ffmpeg). Статус урока
 * PROCESSING → READY / FAILED. Одна попытка: повтор перекодировал бы гигабайты после сбоя, который сам не пройдёт.
 */
class ProcessVideo implements ShouldQueue
{
    /**
     * @readonly
     */
    public string $lessonId;
    /**
     * @readonly
     */
    public string $sourceKey;
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 1;

    public bool $failOnTimeout = true;

    public int $timeout = 3700;

    public function __construct(string $lessonId, string $sourceKey)
    {
        $this->lessonId = $lessonId;
        $this->sourceKey = $sourceKey;
    }

    public function handle(VideoPipeline $pipeline): void
    {
        try {
            $result = $pipeline->process($this->lessonId, $this->sourceKey);
        } catch (VideoException $e) {
            $pipeline->fail($this->lessonId, $this->sourceKey, $e->getMessage());

            return;
        } catch (Throwable $e) {
            report($e);
            $pipeline->fail($this->lessonId, $this->sourceKey, 'Не удалось обработать видео. Попробуйте загрузить файл ещё раз.');

            return;
        }

        if (! $pipeline->finish($this->lessonId, $this->sourceKey, $result)) {
            // Загрузку заменили или видео удалили, пока шла обработка: свои файлы убираем, чужие не трогаем.
            if ($result['hlsDir'] !== null) {
                FileStorage::disk()->deleteDirectory($result['hlsDir']);
            }

            return;
        }
    }

    /** Процесс убит по времени или упал: урок не должен навсегда остаться в PROCESSING. */
    public function failed(Throwable $e): void
    {
        app(VideoPipeline::class)->fail($this->lessonId, $this->sourceKey, 'Обработка видео прервана. Попробуйте загрузить файл ещё раз.');
    }
}
