<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Файлы загрузок (аналог backend/src/services/storage.ts): ключ вида `materials/<имя>`,
 * публичный путь `/storage/<ключ>` (ссылку подписывает FileLinks, раздаёт StorageController).
 * Диск `skillup` — локальный каталог STORAGE_ROOT (config/filesystems.php); S3 подключается тем же интерфейсом.
 * Имя файла генерирует сервер: `<время>-<случайная часть>-<безопасное исходное имя>`, путь из ввода пользователя не берётся.
 */
final class FileStorage
{
    /** Расширения, которые нельзя загружать: исполняемые на сервере и Windows-программы. */
    private const FORBIDDEN_EXTENSIONS = ['php', 'php3', 'php4', 'php5', 'php7', 'php8', 'phtml', 'phar', 'phps', 'cgi', 'asp', 'aspx', 'jsp', 'jspx', 'exe', 'dll', 'msi', 'bat', 'cmd', 'com', 'scr', 'vbs', 'ps1'];

    public static function disk(): \Illuminate\Contracts\Filesystem\Filesystem
    {
        return Storage::disk('skillup');
    }

    /** Файлы лежат на локальном диске (иначе — S3-совместимое хранилище). */
    public static function isLocal(): bool
    {
        return config('filesystems.disks.skillup.driver') === 'local';
    }

    /** Текст ошибки, если файл загружать нельзя, иначе null. */
    public static function rejection(UploadedFile $file, int $maxBytes): ?string
    {
        if (! $file->isValid()) {
            return $file->getError() === UPLOAD_ERR_INI_SIZE || $file->getError() === UPLOAD_ERR_FORM_SIZE ? 'Файл слишком большой' : 'Файл не загружен';
        }
        if ($file->getSize() > $maxBytes) {
            return 'Файл слишком большой';
        }
        return self::forbiddenName($file->getClientOriginalName()) ? 'Этот тип файла загружать нельзя' : null;
    }

    /** Имя с запрещённым расширением. Проверяются все расширения в имени («report.php.txt» тоже): имя сохраняется в ключе файла. */
    public static function forbiddenName(string $name): bool
    {
        $parts = explode('.', strtolower($name));
        foreach (array_slice($parts, 1) as $part) {
            if (in_array(trim($part), self::FORBIDDEN_EXTENSIONS, true)) {
                return true;
            }
        }

        return false;
    }

    /** Сохраняет файл под `<prefix>/<сгенерированное имя>`; возвращает ключ. */
    public static function put(UploadedFile $file, string $prefix): string
    {
        $original = $file->getClientOriginalName();
        $safe = preg_replace('/[^a-zA-Z0-9._-]/', '_', $original) ?? 'file';
        $safe = trim(mb_substr($safe, -80), '.') ?: 'file';
        $key = $prefix.'/'.(int) (microtime(true) * 1000).'-'.Str::lower(Str::random(8)).'-'.$safe;
        self::disk()->putFileAs($prefix, $file, basename($key));

        return $key;
    }

    public static function delete(string $key): void
    {
        $key = self::safeKey($key);
        if ($key !== null && self::disk()->exists($key)) {
            self::disk()->delete($key);
        }
    }

    /** Кладёт локальный файл в хранилище потоком (видео бывают гигабайтными: в память целиком не читаются). */
    public static function putPath(string $localPath, string $key): void
    {
        $stream = fopen($localPath, 'rb');
        try {
            self::disk()->put($key, $stream);
        } finally {
            fclose($stream);
        }
    }

    /** Кладёт все файлы каталога (без вложенных) под префикс `<prefix>/<имя>`. */
    public static function putDirectory(string $localDir, string $prefix): void
    {
        foreach (new \DirectoryIterator($localDir) as $item) {
            if ($item->isFile()) {
                self::putPath($item->getPathname(), $prefix.'/'.$item->getFilename());
            }
        }
    }

    /**
     * Удаляет всё под префиксом, кроме перечисленных ключей. Префикс — только вида `videos/<uuid>`:
     * произвольный путь отсюда не стирается (в Node «..» в идентификаторе выводил удаление за пределы каталога).
     *
     * @param  list<string>  $keep
     */
    public static function purge(string $prefix, array $keep = []): void
    {
        if (preg_match('#^videos/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$#i', $prefix) !== 1) {
            throw new \InvalidArgumentException('Недопустимый префикс для удаления');
        }
        $disk = self::disk();
        foreach ($disk->allFiles($prefix) as $file) {
            if (! in_array($file, $keep, true)) {
                $disk->delete($file);
            }
        }
        foreach ($disk->directories($prefix) as $dir) {
            if ($disk->allFiles($dir) === []) {
                $disk->deleteDirectory($dir);
            }
        }
        if ($keep === []) {
            $disk->deleteDirectory($prefix);
        }
    }

    /** Путь к файлу на локальном диске: для локального хранилища — сам файл, для S3 — копия в рабочем каталоге. */
    public static function localPath(string $key, string $workDir): string
    {
        if (self::isLocal()) {
            return self::disk()->path($key);
        }
        $target = rtrim($workDir, '/\\').DIRECTORY_SEPARATOR.'source'.(($ext = pathinfo($key, PATHINFO_EXTENSION)) !== '' ? '.'.$ext : '');
        $in = self::disk()->readStream($key);
        $out = fopen($target, 'wb');
        stream_copy_to_stream($in, $out);
        fclose($out);
        fclose($in);

        return $target;
    }

    /** Публичный путь файла: `/storage/<ключ>`. */
    public static function url(string $key): string
    {
        return '/storage/'.$key;
    }

    /** Ключ из публичного пути (`/storage/materials/x.pdf` → `materials/x.pdf`) или null, если путь не наш или небезопасен. */
    public static function keyFromUrl(?string $url): ?string
    {
        if ($url === null || strncmp($url, '/storage/', strlen('/storage/')) !== 0) {
            return null;
        }

        return self::safeKey((string) substr($url, strlen('/storage/')));
    }

    /** Ключ без выхода из каталога: никаких `..`, обратных слэшей, NUL и абсолютных путей. */
    public static function safeKey(string $key): ?string
    {
        if ($key === '' || strpos($key, "\0") !== false || strpos($key, '\\') !== false || strncmp($key, '/', strlen('/')) === 0) {
            return null;
        }
        foreach (explode('/', $key) as $part) {
            if ($part === '' || $part === '.' || $part === '..') {
                return null;
            }
        }

        return $key;
    }
}
