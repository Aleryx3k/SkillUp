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
        // Проверяются все расширения в имени («report.php.txt» тоже): имя сохраняется в ключе файла.
        $parts = explode('.', strtolower($file->getClientOriginalName()));
        foreach (array_slice($parts, 1) as $part) {
            if (in_array(trim($part), self::FORBIDDEN_EXTENSIONS, true)) {
                return 'Этот тип файла загружать нельзя';
            }
        }

        return null;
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

    /** Публичный путь файла: `/storage/<ключ>`. */
    public static function url(string $key): string
    {
        return '/storage/'.$key;
    }

    /** Ключ из публичного пути (`/storage/materials/x.pdf` → `materials/x.pdf`) или null, если путь не наш или небезопасен. */
    public static function keyFromUrl(?string $url): ?string
    {
        if ($url === null || ! str_starts_with($url, '/storage/')) {
            return null;
        }

        return self::safeKey(substr($url, strlen('/storage/')));
    }

    /** Ключ без выхода из каталога: никаких `..`, обратных слэшей, NUL и абсолютных путей. */
    public static function safeKey(string $key): ?string
    {
        if ($key === '' || str_contains($key, "\0") || str_contains($key, '\\') || str_starts_with($key, '/')) {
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
