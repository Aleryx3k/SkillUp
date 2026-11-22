<?php

namespace App\Jobs;

use App\Models\Lesson;
use App\Services\FileStorage;
use App\Services\VideoPipeline;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\DB;
use Throwable;

/** Автосубтитры (Whisper): результат пишется в урок, если исходное видео урока не успели заменить или удалить. */
class GenerateSubtitles implements ShouldQueue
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

    public int $timeout = 4 * 3600 + 3700;

    public function __construct(string $lessonId, string $sourceKey)
    {
        $this->lessonId = $lessonId;
        $this->sourceKey = $sourceKey;
    }

    public function handle(VideoPipeline $pipeline): void
    {
        try {
            [$key, $note] = $pipeline->subtitles($this->lessonId, $this->sourceKey);
        } catch (Throwable $e) {
            report($e);
            [$key, $note] = [null, 'Не удалось сгенерировать субтитры.'];
        }

        DB::transaction(function () use ($key, $note): void {
            $lesson = Lesson::query()->lockForUpdate()->find($this->lessonId);
            if ($lesson === null || $lesson->video_s3_key !== $this->sourceKey) {
                // Видео заменили или удалили, пока шло распознавание: результат чужой, выбрасываем.
                if ($key !== null) {
                    FileStorage::delete($key);
                }

                return;
            }
            if ($key === null) {
                $lesson->forceFill(['video_error' => $note])->save();

                return;
            }
            $final = 'videos/'.$lesson->id.'/subtitles.vtt';
            FileStorage::disk()->move($key, $final);
            $lesson->forceFill(['subtitles_vtt_url' => FileStorage::url($final)])->save();
        });
    }
}
