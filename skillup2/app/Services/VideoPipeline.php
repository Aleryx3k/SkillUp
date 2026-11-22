<?php

namespace App\Services;

use App\Models\Lesson;
use App\Models\VideoKey;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Throwable;

/**
 * Обработка видео урока (перенос backend/src/services/videoPipeline.ts + subtitleWorker.ts).
 * Отличия от Node (docs/PHP_DESIGN.md, блок 2.9): работа идёт в очереди, а не внутри запроса; файл проверяется
 * ffprobe до перекодирования (в Node ffmpeg открывал что угодно, в том числе плейлисты, ссылающиеся на файлы сервера);
 * у шифрования свой случайный IV (в Node он совпадал с ключом); результат записывается, только если загрузку не
 * заменила более новая.
 */
final class VideoPipeline
{
    /** Форматы-контейнеры, которые принимаются (имена демультиплексоров ffprobe). */
    private const ALLOWED_FORMATS = ['matroska', 'webm', 'mov', 'mp4', 'm4a', '3gp', '3g2', 'avi', 'mpegts', 'mpeg', 'flv', 'asf', 'ogg', 'm4v', 'mpegvideo', 'mj2'];

    /** Контейнеры, допустимые для записи вебинара: видео-контейнеры плюс отдельные аудиоформаты. */
    public const RECORDING_FORMATS = ['matroska', 'webm', 'mov', 'mp4', 'm4a', '3gp', '3g2', 'avi', 'mpegts', 'mpeg', 'flv', 'asf', 'ogg', 'm4v', 'mpegvideo', 'mj2', 'mp3', 'wav', 'flac', 'aac', 'ac3', 'amr', 'aiff'];

    /**
     * Форматы файла по содержимому (имена демультиплексоров ffprobe): [] — не медиафайл; null — ffprobe не установлен и
     * проверить нельзя (вызывающий тогда полагается на расширение).
     *
     * @return list<string>|null
     */
    public static function containerFormats(string $path): ?array
    {
        if (! self::available('ffprobe')) {
            return null;
        }
        $probe = self::run(array_merge(self::command('ffprobe'), ['-v', 'error', '-protocol_whitelist', 'file', '-show_entries', 'format=format_name', '-of', 'default=nw=1:nk=1', $path]), 120);

        return $probe->isSuccessful() ? array_values(array_filter(explode(',', strtolower(trim($probe->getOutput()))))) : [];
    }

    /** @return list<string> команда + аргументы из настройки (строка или массив) */
    public static function command(string $tool): array
    {
        $value = config("skillup.media.$tool");

        return array_values(array_map('strval', (array) $value));
    }

    /** Запуск без оболочки: аргументы не интерпретируются shell, файл передаётся отдельным аргументом. */
    public static function run(array $command, int $timeout): Process
    {
        // Python (Whisper) на Windows пишет в консольной кодировке (cp1251) и падает на любом символе вне неё, даже в `--help`:
        // без UTF-8 проверка «Whisper установлен» ложно отвечает «нет». Остальным программам эти переменные не мешают.
        // Окружение передаётся целиком (getenv): встроенный сервер PHP не отдаёт Process всё окружение, и Python без SystemRoot
        // на Windows не может инициализировать сокеты (WinError 10106).
        $process = new Process($command, null, ['PYTHONUTF8' => '1', 'PYTHONIOENCODING' => 'utf-8'] + getenv(), null, $timeout);
        try {
            $process->run();
        } catch (Throwable $exception) {
            // нет такой программы / превышено время: вызывающий смотрит на isSuccessful()
        }

        return $process;
    }

    public static function available(string $tool): bool
    {
        $args = $tool === 'whisper' ? ['--help'] : ['-version'];

        // Whisper при холодном старте импортирует torch десятки секунд: короткий таймаут давал бы ложное «не установлен».
        return self::run(array_merge(self::command($tool), $args), $tool === 'whisper' ? 90 : 20)->isSuccessful();
    }

    /**
     * @return array{mode: string, videoUrl: string, hlsPlaylistUrl: ?string, keyHex: ?string, note: string, hlsDir: ?string}
     */
    public function process(string $lessonId, string $sourceKey): array
    {
        $work = storage_path('app/tmp/video-'.Str::uuid());
        mkdir($work, 0700, true);
        try {
            $source = FileStorage::localPath($sourceKey, $work);
            $videoUrl = FileStorage::url($sourceKey);

            if (! self::available('ffmpeg')) {
                return ['mode' => 'original', 'videoUrl' => $videoUrl, 'hlsPlaylistUrl' => null, 'keyHex' => null, 'hlsDir' => null,
                    'note' => 'ffmpeg не установлен — видео доступно в исходном формате без HLS и DRM.'];
            }
            $this->assertVideo($source);

            $out = $work.DIRECTORY_SEPARATOR.'hls';
            mkdir($out, 0700, true);
            $key = random_bytes(16);
            $iv = bin2hex(random_bytes(16));
            $keyPath = $out.DIRECTORY_SEPARATOR.'enc.key';
            file_put_contents($keyPath, $key);
            $base = config('skillup.media.api_public_url');
            $uri = ($base ? rtrim((string) $base, '/') : '').'/v1/videos/key/'.$lessonId;
            $keyInfo = $out.DIRECTORY_SEPARATOR.'enc.keyinfo';
            file_put_contents($keyInfo, "$uri\n$keyPath\n$iv");

            $run = self::run(array_merge(self::command('ffmpeg'), ['-nostdin', '-y', '-protocol_whitelist', 'file', '-i', $source, '-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn', '-c:v', 'libx264', '-crf', '21', '-preset', 'fast', '-c:a', 'aac', '-b:a', '128k', '-hls_time', '4', '-hls_playlist_type', 'vod', '-hls_key_info_file', $keyInfo, '-hls_segment_filename', $out.DIRECTORY_SEPARATOR.'segment_%03d.ts', $out.DIRECTORY_SEPARATOR.'index.m3u8']), 3600);

            if (! $run->isSuccessful()) {
                // Как в Node: транскодирование не удалось — видео остаётся в исходном формате, причина в заметке (без путей сервера).
                $err = str_replace([$work, dirname($source)], '', $run->getErrorOutput());

                return ['mode' => 'original', 'videoUrl' => $videoUrl, 'hlsPlaylistUrl' => null, 'keyHex' => null, 'hlsDir' => null,
                    'note' => 'Ошибка ffmpeg: '.mb_substr(trim($err), -300)];
            }

            // Ключ и файл с параметрами в хранилище не попадают: ключ выдаёт только API.
            unlink($keyPath);
            unlink($keyInfo);
            $hlsDir = 'videos/'.$lessonId.'/hls-'.Str::lower(Str::random(8));
            FileStorage::putDirectory($out, $hlsDir);

            return ['mode' => 'hls', 'videoUrl' => $videoUrl, 'hlsPlaylistUrl' => FileStorage::url($hlsDir.'/index.m3u8'), 'keyHex' => bin2hex($key), 'hlsDir' => $hlsDir,
                'note' => 'HLS-транскодинг завершён (шифрование AES-128).'];
        } finally {
            self::removeDirectory($work);
        }
    }

    /** Файл должен быть обычным видеоконтейнером: плейлисты, списки склейки и тому подобное отклоняются. */
    private function assertVideo(string $source): void
    {
        if (! self::available('ffprobe')) {
            throw new VideoException('ffprobe не найден: файл нельзя проверить перед обработкой.');
        }
        $probe = self::run(array_merge(self::command('ffprobe'), ['-v', 'error', '-protocol_whitelist', 'file', '-show_entries', 'format=format_name', '-of', 'default=nw=1:nk=1', $source]), 120);
        $names = array_filter(explode(',', strtolower(trim($probe->getOutput()))));
        if (! $probe->isSuccessful() || $names === [] || array_diff($names, self::ALLOWED_FORMATS) !== []) {
            throw new VideoException('Файл не распознан как видео (допустимы mp4, mov, mkv, webm, avi и подобные контейнеры).');
        }
    }

    /**
     * Результат обработки в базу: только если эта загрузка всё ещё актуальна. Возвращает false, когда её заменили
     * новой загрузкой или удалили видео (тогда вызывающий убирает свои файлы).
     */
    public function finish(string $lessonId, string $sourceKey, array $result): bool
    {
        return DB::transaction(function () use ($lessonId, $sourceKey, $result): bool {
            $lesson = Lesson::query()->lockForUpdate()->find($lessonId);
            if ($lesson === null || $lesson->video_s3_key !== $sourceKey || $lesson->video_status !== 'PROCESSING') {
                return false;
            }
            $lesson->forceFill([
                'video_status' => 'READY',
                'video_url' => $result['videoUrl'],
                'hls_playlist_url' => $result['hlsPlaylistUrl'],
                'video_error' => $result['note'],
            ])->save();
            VideoKey::query()->where('lesson_id', $lessonId)->delete();
            if ($result['keyHex'] !== null) {
                (new VideoKey)->forceFill(['lesson_id' => $lessonId, 'key_hex' => $result['keyHex']])->save();
            }

            return true;
        });
    }

    public function fail(string $lessonId, string $sourceKey, string $message): void
    {
        DB::transaction(function () use ($lessonId, $sourceKey, $message): void {
            $lesson = Lesson::query()->lockForUpdate()->find($lessonId);
            if ($lesson !== null && $lesson->video_s3_key === $sourceKey && $lesson->video_status === 'PROCESSING') {
                $lesson->forceFill(['video_status' => 'FAILED', 'video_error' => mb_substr($message, 0, 500)])->save();
            }
        });
    }

    /** Субтитры Whisper: аудио через ffmpeg → whisper → VTT во временном ключе. Возвращает [ключ|null, заметка]. */
    public function subtitles(string $lessonId, string $sourceKey): array
    {
        if (! self::available('whisper')) {
            return [null, 'Whisper не установлен — автогенерация недоступна. Загрузите VTT-файл вручную.'];
        }
        $work = storage_path('app/tmp/subs-'.Str::uuid());
        mkdir($work, 0700, true);
        try {
            $source = FileStorage::localPath($sourceKey, $work);
            $this->assertVideo($source);
            $audio = $work.DIRECTORY_SEPARATOR.'audio.mp3';
            $conv = self::run(array_merge(self::command('ffmpeg'), ['-nostdin', '-y', '-protocol_whitelist', 'file', '-i', $source, '-vn', '-acodec', 'libmp3lame', '-q:a', '4', $audio]), 3600);
            if (! $conv->isSuccessful()) {
                return [null, 'Не удалось извлечь аудио (нужен ffmpeg).'];
            }
            $outDir = $work.DIRECTORY_SEPARATOR.'subs';
            mkdir($outDir, 0700, true);
            $run = self::run(array_merge(self::command('whisper'), [$audio, '--model', (string) config('skillup.media.whisper_model'), '--language', 'Russian', '--output_format', 'vtt', '--output_dir', $outDir]), 4 * 3600);
            if (! $run->isSuccessful()) {
                return [null, 'Ошибка Whisper при распознавании.'];
            }
            $vtt = collect(scandir($outDir))->first(fn ($f) => substr_compare(strtolower($f), '.vtt', -strlen('.vtt')) === 0);
            if ($vtt === null) {
                return [null, 'VTT-файл не создан.'];
            }
            $key = 'videos/'.$lessonId.'/subtitles-'.Str::lower(Str::random(8)).'.tmp';
            FileStorage::putPath($outDir.DIRECTORY_SEPARATOR.$vtt, $key);

            return [$key, 'Субтитры сгенерированы (Whisper).'];
        } finally {
            self::removeDirectory($work);
        }
    }

    /** Рабочие каталоги убитых процессов (таймаут, нехватка памяти) старше суток удаляются: в них копии видео. */
    public static function cleanStaleTemp(int $hours = 24): int
    {
        $removed = 0;
        foreach (glob(storage_path('app/tmp/{video-,subs-}*'), GLOB_BRACE) ?: [] as $dir) {
            if (is_dir($dir) && filemtime($dir) < time() - $hours * 3600) {
                self::removeDirectory($dir);
                $removed++;
            }
        }

        return $removed;
    }

    private static function removeDirectory(string $dir): void
    {
        if (! is_dir($dir)) {
            return;
        }
        foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS), \RecursiveIteratorIterator::CHILD_FIRST) as $item) {
            $item->isDir() ? @rmdir($item->getPathname()) : @unlink($item->getPathname());
        }
        @rmdir($dir);
    }
}
