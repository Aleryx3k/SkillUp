<?php

namespace App\Console\Commands;

use App\Services\FileStorage;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Перенос загруженных файлов из каталога storage прежнего (Node) бэкенда в хранилище PHP (STORAGE_ROOT или S3).
 * Переносятся только файлы, на которые ссылается база (материалы, сдачи, сертификаты, записи вебинаров, видео, субтитры, HLS):
 * в каталоге Node рядом лежит мусор тестовых прогонов. Не переносятся:
 *  - ключи шифрования HLS (enc.key, enc.keyinfo): в Node они лежали рядом с плейлистом, в PHP ключи только в базе, зашифрованными;
 *  - файлы с запрещёнными расширениями (php, exe…) и всё, что выходит за пределы каталога.
 * В плейлистах HLS адрес ключа (абсолютный, с хоста Node) заменяется относительным /v1/videos/key/<урок>:
 * плеер добавляет токен только к запросам на тот же сервер, что и плейлист.
 * Существующие в хранилище файлы не перезаписываются. Повторный запуск безопасен.
 *
 *   php artisan skillup:import-files C:\path\to\backend\storage [--dry-run]
 */
class ImportFiles extends Command
{
    protected $signature = 'skillup:import-files {dir : Каталог storage прежнего бэкенда} {--dry-run : Только показать, что будет перенесено}';

    protected $description = 'Перенести файлы из storage Node-бэкенда в хранилище PHP';

    private const SECRET_FILES = ['enc.key', 'enc.keyinfo'];

    public function handle(): int
    {
        $root = realpath((string) $this->argument('dir'));
        if ($root === false || ! is_dir($root)) {
            $this->error('Каталог не найден.');

            return self::FAILURE;
        }
        $dry = (bool) $this->option('dry-run');
        $stats = ['copied' => 0, 'exists' => 0, 'missing' => [], 'skipped' => []];

        foreach ($this->referencedKeys() as $key => $lessonId) {
            $this->transfer($root, $key, $lessonId, $dry, $stats);
        }

        $this->info(sprintf('%s: перенесено %d, уже в хранилище %d, нет в каталоге %d, пропущено %d.', $dry ? 'Проверка' : 'Готово', $stats['copied'], $stats['exists'], count($stats['missing']), count($stats['skipped'])));
        foreach ($stats['missing'] as $key) {
            $this->warn("  нет файла: {$key}");
        }
        foreach ($stats['skipped'] as [$key, $why]) {
            $this->line("  пропущен: {$key} ({$why})");
        }

        return self::SUCCESS;
    }

    /**
     * Ключи хранилища, на которые ссылается база: ключ => id урока (для плейлистов HLS) или null.
     *
     * @return array<string, ?string>
     */
    private function referencedKeys(): array
    {
        $keys = [];
        $add = function (?string $value, ?string $lessonId = null) use (&$keys): void {
            $key = $value === null ? null : (FileStorage::keyFromUrl($value) ?? FileStorage::safeKey($value));
            if ($key !== null) {
                $keys[$key] ??= $lessonId;
            }
        };
        foreach (DB::table('materials')->pluck('file_url') as $v) {
            $add($v);
        }
        foreach (DB::table('assignment_submissions')->whereNotNull('file_url')->pluck('file_url') as $v) {
            $add($v);
        }
        foreach (DB::table('certificates')->pluck('pdf_s3_url') as $v) {
            $add($v);
        }
        foreach (DB::table('webinars')->whereNotNull('recording_s3_key')->pluck('recording_s3_key') as $v) {
            $add($v);
        }
        foreach (DB::table('lessons')->get(['id', 'video_s3_key', 'video_url', 'hls_playlist_url', 'subtitles_vtt_url']) as $l) {
            $add($l->video_s3_key);
            $add($l->video_url);
            $add($l->subtitles_vtt_url);
            $playlist = $l->hls_playlist_url === null ? null : FileStorage::keyFromUrl($l->hls_playlist_url);
            if ($playlist !== null) {
                // Весь каталог HLS: плейлист и сегменты (сегменты в базе не перечислены).
                $keys[$playlist] = $l->id;
                $this->hlsFiles[$l->id] = dirname($playlist);
            }
        }
        // Файлы каталога HLS (кроме ключей) добавляются после того, как известен корень.
        foreach ($this->hlsFiles as $lessonId => $dir) {
            $abs = realpath((string) $this->argument('dir').DIRECTORY_SEPARATOR.$dir);
            if ($abs === false || ! is_dir($abs)) {
                continue;
            }
            foreach (scandir($abs) as $name) {
                if ($name !== '.' && $name !== '..' && is_file($abs.DIRECTORY_SEPARATOR.$name)) {
                    $keys[$dir.'/'.$name] ??= $lessonId;
                }
            }
        }

        return $keys;
    }

    /** @var array<string, string> id урока => каталог HLS */
    private array $hlsFiles = [];

    private function transfer(string $root, string $key, ?string $lessonId, bool $dry, array &$stats): void
    {
        $name = basename($key);
        if (in_array($name, self::SECRET_FILES, true)) {
            $stats['skipped'][] = [$key, 'ключ шифрования остаётся только в базе'];

            return;
        }
        if (FileStorage::forbiddenName($name)) {
            $stats['skipped'][] = [$key, 'запрещённое расширение'];

            return;
        }
        $path = realpath($root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $key));
        if ($path === false || ! is_file($path)) {
            $stats['missing'][] = $key;

            return;
        }
        if (strncmp($path, $root.DIRECTORY_SEPARATOR, strlen($root.DIRECTORY_SEPARATOR)) !== 0) {
            $stats['skipped'][] = [$key, 'вне каталога'];

            return;
        }
        if (FileStorage::disk()->exists($key)) {
            $stats['exists']++;

            return;
        }
        if (! $dry) {
            if ($lessonId !== null && substr_compare(strtolower($key), '.m3u8', -strlen('.m3u8')) === 0) {
                $text = (string) file_get_contents($path);
                $text = preg_replace('~URI="[^"]*?/v1/videos/key/([0-9a-fA-F-]{36})"~', 'URI="/v1/videos/key/$1"', $text) ?? $text;
                FileStorage::disk()->put($key, $text);
            } else {
                FileStorage::putPath($path, $key);
            }
        }
        $stats['copied']++;
    }
}
