<?php

namespace App\Support;

use App\Services\FileLinks;

/**
 * Видео-поля урока в ответах API. Ссылки на исходное видео и субтитры подписываются (`<video src>` и `<track>` не
 * умеют передавать Authorization); плейлист HLS — адрес /v1/videos/<урок>/playlist.m3u8 (токен добавляет hls.js; сегменты и ключ
 * в самом плейлисте уже с подписями).
 * Тем, кто не управляет курсом, не показываются: внутренний ключ хранилища, заметка конвейера (в ней бывает текст ошибки
 * ffmpeg) и ссылка на исходник, если есть защищённый HLS (иначе шифрование обходилось бы скачиванием исходника).
 */
final class VideoLinks
{
    /** @param array<string, mixed> $lesson уже в camelCase */
    public static function present(array $lesson, bool $manage): array
    {
        $hls = ($lesson['hlsPlaylistUrl'] ?? null) !== null;
        // Плейлист HLS собирает приложение (VideoController::playlist): в нём сегменты и ключ с короткоживущими подписями.
        if ($hls && isset($lesson['id']) && is_string($lesson['id'])) {
            $lesson['hlsPlaylistUrl'] = '/v1/videos/'.$lesson['id'].'/playlist.m3u8';
        }
        foreach (['videoUrl', 'subtitlesVttUrl'] as $field) {
            if (isset($lesson[$field])) {
                $lesson[$field] = FileLinks::sign($lesson[$field]);
            }
        }
        if (! $manage) {
            if ($hls && array_key_exists('videoUrl', $lesson)) {
                $lesson['videoUrl'] = null;
            }
            foreach (['videoS3Key', 'videoError'] as $field) {
                if (array_key_exists($field, $lesson)) {
                    $lesson[$field] = null;
                }
            }
        }

        return $lesson;
    }

    /** Все уроки курса (`modules[].lessons[]`) в ответе каталога. */
    public static function presentCourse(array $course, bool $manage): array
    {
        foreach ($course['modules'] ?? [] as $i => $module) {
            foreach ($module['lessons'] ?? [] as $j => $lesson) {
                $course['modules'][$i]['lessons'][$j] = self::present($lesson, $manage);
            }
        }

        return $course;
    }
}
