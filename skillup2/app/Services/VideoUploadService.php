<?php

namespace App\Services;

use App\Jobs\ProcessVideo;
use App\Models\Lesson;
use App\Models\VideoKey;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Обработка и сохранение загружаемых видеофайлов уроков.
 */
class VideoUploadService
{
    public const MAX_VIDEO = 2 * 1024 * 1024 * 1024; // 2 GB

    public const VIDEO_EXTENSIONS = ['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi', 'mpeg', 'mpg', 'ts', 'm2ts', '3gp', 'wmv', 'flv', 'ogv', 'ogg'];

    /**
     * @return array{success: bool, error?: string, status: int}
     */
    public function upload(Lesson $lesson, UploadedFile $file): array
    {
        if ($error = FileStorage::rejection($file, self::MAX_VIDEO)) {
            return ['success' => false, 'error' => $error, 'status' => $error === 'Файл слишком большой' ? 413 : 400];
        }

        $ext = strtolower(pathinfo($file->getClientOriginalName(), PATHINFO_EXTENSION));
        if (! in_array($ext, self::VIDEO_EXTENSIONS, true)) {
            return ['success' => false, 'error' => 'Допустимы только видеофайлы ('.implode(', ', array_slice(self::VIDEO_EXTENSIONS, 0, 8)).'…)', 'status' => 400];
        }

        $key = FileStorage::put($file, 'videos/'.$lesson->id);
        $previous = [];

        try {
            $found = DB::transaction(function () use ($lesson, $key, &$previous): bool {
                $locked = Lesson::query()->lockForUpdate()->find($lesson->id);
                if ($locked === null) {
                    return false;
                }
                $previous = [$locked->video_s3_key, FileStorage::keyFromUrl($locked->hls_playlist_url)];
                $locked->forceFill([
                    'video_status' => 'PROCESSING',
                    'video_error' => null,
                    'video_s3_key' => $key,
                    'video_url' => null,
                    'hls_playlist_url' => null,
                ])->save();
                VideoKey::query()->where('lesson_id', $lesson->id)->delete();

                return true;
            });
        } catch (Throwable $e) {
            FileStorage::delete($key);
            throw $e;
        }

        if (! $found) {
            FileStorage::delete($key);

            return ['success' => false, 'error' => 'Урок не найден', 'status' => 404];
        }

        [$oldSource, $oldPlaylist] = $previous;
        if ($oldSource !== null && $oldSource !== $key && strncmp($oldSource, 'videos/'.$lesson->id.'/', strlen('videos/'.$lesson->id.'/')) === 0) {
            FileStorage::delete($oldSource);
        }
        if ($oldPlaylist !== null && strncmp($oldPlaylist, 'videos/'.$lesson->id.'/hls-', strlen('videos/'.$lesson->id.'/hls-')) === 0) {
            FileStorage::disk()->deleteDirectory(dirname($oldPlaylist));
        }

        ProcessVideo::dispatch($lesson->id, $key);

        return ['success' => true, 'status' => 202];
    }
}
