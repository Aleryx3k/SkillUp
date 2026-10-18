<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;

/**
 * Подписанные короткоживущие ссылки на файлы. Ссылки в `<a href>` и `<video src>` не могут нести заголовок
 * Authorization, поэтому ответы API отдают `/storage/<ключ>?expires=…&signature=…`: подпись выдаётся только
 * тем, у кого есть право на файл, и действует config('skillup.file_link_ttl') секунд (по умолчанию 3 часа).
 */
final class FileLinks
{
    /** Подписанный относительный путь для публичного пути файла; чужие и пустые значения возвращаются как есть. */
    public static function sign(?string $url): ?string
    {
        $key = FileStorage::keyFromUrl($url);
        if ($key === null) {
            return $url;
        }

        return URL::temporarySignedRoute('storage.file', now()->addSeconds((int) config('skillup.file_link_ttl')), ['path' => $key], absolute: false);
    }

    /** Подписанная ссылка на файл хранилища с заданным сроком (сегменты HLS). */
    public static function signKey(string $key, int $ttlSeconds): string
    {
        return URL::temporarySignedRoute('storage.file', now()->addSeconds($ttlSeconds), ['path' => $key], absolute: false);
    }

    public static function hasValidSignature(Request $request): bool
    {
        return $request->hasValidRelativeSignature();
    }
}
