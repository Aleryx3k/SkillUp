<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateSubtitles;
use App\Jobs\ProcessVideo;
use App\Models\Lesson;
use App\Models\User;
use App\Models\VideoKey;
use App\Services\FileLinks;
use App\Services\FileStorage;
use App\Services\VideoPipeline;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\VideoLinks;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\Response;

/**
 * Видео урока (backend/src/routes/videos.ts + GET /videos/key/:lessonId из api.ts). Отличия от Node (D2, D5):
 * загрузку, субтитры и удаление выполняет владелец курса или администратор (R5); статус и ключ HLS — записанные,
 * владелец и администратор (R7); обработка идёт в очереди (ответ 202 сразу, статус опрашивает фронтенд, как и раньше);
 * принимаются только видеоконтейнеры; удаление не выходит за каталог урока; субтитры Whisper запускаются в очереди.
 */
class VideoController extends Controller
{
    private const MAX_VIDEO = 2 * 1024 * 1024 * 1024;

    private const MAX_VTT = 8 * 1024 * 1024;

    private const VIDEO_EXTENSIONS = ['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi', 'mpeg', 'mpg', 'ts', 'm2ts', '3gp', 'wmv', 'flv', 'ogv', 'ogg'];

    public function status(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        $course = $lesson->module->course;
        $manage = CourseAccess::canManage($request->user(), $course);
        if (! $manage && ! CourseAccess::isEnrolled($request->user(), $course->id)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы увидеть видео'], 403);
        }

        return response()->json(VideoLinks::present([
            'id' => $lesson->id,
            'videoStatus' => $lesson->video_status,
            'videoUrl' => $lesson->video_url,
            'hlsPlaylistUrl' => $lesson->hls_playlist_url,
            'subtitlesVttUrl' => $lesson->subtitles_vtt_url,
            'videoError' => $lesson->video_error,
            'videoS3Key' => $lesson->video_s3_key,
        ], $manage));
    }

    public function upload(Request $request, string $id): JsonResponse
    {
        $file = $request->file('file');
        if ($file === null || is_array($file)) {
            // Тело больше post_max_size PHP отбрасывает целиком: файла «нет», хотя пользователь его выбрал.
            $limit = self::iniBytes((string) ini_get('post_max_size'));
            if ($limit > 0 && (int) $request->server('CONTENT_LENGTH') > $limit) {
                return response()->json(['error' => 'Файл слишком большой'], 413);
            }

            return response()->json(['error' => 'Файл видео не загружен'], 400);
        }
        [$lesson, $denied] = $this->managed($request, $id, 'Загружать видео может владелец курса или администратор');
        if ($denied) {
            return $denied;
        }
        if ($error = FileStorage::rejection($file, self::MAX_VIDEO)) {
            return response()->json(['error' => $error], $error === 'Файл слишком большой' ? 413 : 400);
        }
        $ext = strtolower(pathinfo($file->getClientOriginalName(), PATHINFO_EXTENSION));
        if (! in_array($ext, self::VIDEO_EXTENSIONS, true)) {
            return response()->json(['error' => 'Допустимы только видеофайлы ('.implode(', ', array_slice(self::VIDEO_EXTENSIONS, 0, 8)).'…)'], 400);
        }

        $key = FileStorage::put($file, 'videos/'.$lesson->id);
        $previous = [];
        DB::transaction(function () use ($lesson, $key, &$previous): void {
            // Новая загрузка заменяет предыдущую: старые ссылки и ключ перестают действовать сразу.
            $locked = Lesson::query()->lockForUpdate()->find($lesson->id);
            $previous = [$locked->video_s3_key, FileStorage::keyFromUrl($locked->hls_playlist_url)];
            $locked->forceFill(['video_status' => 'PROCESSING', 'video_error' => null, 'video_s3_key' => $key, 'video_url' => null, 'hls_playlist_url' => null])->save();
            VideoKey::query()->where('lesson_id', $lesson->id)->delete();
        });
        // Прежний исходник и HLS не нужны (ручные субтитры остаются). Удаляются только известные по строке урока файлы:
        // перечисление каталога задело бы файл параллельной загрузки, ещё не записанный в базу.
        [$oldSource, $oldPlaylist] = $previous;
        if ($oldSource !== null && $oldSource !== $key && strncmp($oldSource, 'videos/'.$lesson->id.'/', strlen('videos/'.$lesson->id.'/')) === 0) {
            FileStorage::delete($oldSource);
        }
        if ($oldPlaylist !== null && strncmp($oldPlaylist, 'videos/'.$lesson->id.'/hls-', strlen('videos/'.$lesson->id.'/hls-')) === 0) {
            FileStorage::disk()->deleteDirectory(dirname($oldPlaylist));
        }

        ProcessVideo::dispatch($lesson->id, $key);

        return response()->json(['status' => 'PROCESSING'], 202);
    }

    public function generateSubtitles(Request $request, string $id): JsonResponse
    {
        [$lesson, $denied] = $this->managed($request, $id, 'Запускать субтитры может владелец курса или администратор');
        if ($denied) {
            return $denied;
        }
        if (! $lesson->video_s3_key) {
            return response()->json(['error' => 'Сначала загрузите видео'], 400);
        }
        if ($lesson->video_status !== 'READY') {
            return response()->json(['error' => 'Видео ещё не готово: дождитесь окончания обработки'], 409);
        }
        if (! FileStorage::disk()->exists($lesson->video_s3_key)) {
            return response()->json(['error' => 'Исходный файл недоступен для обработки'], 400);
        }
        if (! VideoPipeline::available('whisper')) {
            return response()->json(['ok' => false, 'note' => 'Whisper не установлен — автогенерация недоступна. Загрузите VTT-файл вручную.', 'subtitlesVttUrl' => FileLinks::sign($lesson->subtitles_vtt_url)]);
        }

        GenerateSubtitles::dispatch($lesson->id, $lesson->video_s3_key);

        return response()->json(['ok' => true, 'note' => 'Генерация субтитров запущена. Они появятся в уроке, когда распознавание закончится.', 'subtitlesVttUrl' => FileLinks::sign($lesson->subtitles_vtt_url)]);
    }

    public function uploadSubtitles(Request $request, string $id): JsonResponse
    {
        $file = $request->file('file');
        if ($file === null || is_array($file)) {
            return response()->json(['error' => 'VTT-файл не загружен'], 400);
        }
        [$lesson, $denied] = $this->managed($request, $id, 'Загружать субтитры может владелец курса или администратор');
        if ($denied) {
            return $denied;
        }
        if (! $file->isValid() || $file->getSize() > self::MAX_VTT) {
            return response()->json(['error' => 'Файл слишком большой'], 413);
        }
        $text = (string) file_get_contents($file->getRealPath());
        $text = preg_replace('/^\xEF\xBB\xBF/', '', $text);
        if (! mb_check_encoding($text, 'UTF-8') || preg_match('/^WEBVTT(?:[ \t\r\n]|$)/', $text) !== 1) {
            return response()->json(['error' => 'Файл не похож на WebVTT: он должен быть в UTF-8 и начинаться со строки WEBVTT'], 400);
        }

        $key = 'videos/'.$lesson->id.'/subtitles.vtt';
        FileStorage::disk()->put($key, $text);
        $lesson->forceFill(['subtitles_vtt_url' => FileStorage::url($key)])->save();

        return response()->json(VideoLinks::present(Camel::keys($lesson->refresh()->toArray()), true));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        [$lesson, $denied] = $this->managed($request, $id, 'Удалять видео может владелец курса или администратор');
        if ($denied) {
            return $denied;
        }
        DB::transaction(function () use ($lesson): void {
            Lesson::query()->lockForUpdate()->find($lesson->id)->forceFill([
                'video_status' => 'NONE', 'video_s3_key' => null, 'video_url' => null, 'hls_playlist_url' => null, 'subtitles_vtt_url' => null, 'video_error' => null,
            ])->save();
            VideoKey::query()->where('lesson_id', $lesson->id)->delete();
        });
        // Файлы — после того как состояние в базе сброшено: при сбое урок уже без видео, а не со ссылками в пустоту.
        FileStorage::purge('videos/'.$lesson->id);

        return response()->json(['ok' => true]);
    }

    /** Возможности обработки: драйвер хранилища, ffmpeg, whisper (проверка запускает программы — результат кэшируется на минуту). */
    public function capabilities(): JsonResponse
    {
        $tools = Cache::remember('media:capabilities', 60, fn () => [
            'ffmpeg' => VideoPipeline::available('ffmpeg'),
            'whisper' => VideoPipeline::available('whisper'),
        ]);

        return response()->json([
            'driver' => FileStorage::isLocal() ? 'local' : 's3',
            'ffmpeg' => $tools['ffmpeg'],
            'whisper' => $tools['whisper'],
            'nonce' => bin2hex(random_bytes(4)),
        ]);
    }

    /**
     * Плейлист HLS для плеера (защита видео): тот же файл, но сегменты — подписанные ссылки на config('skillup.video_segment_ttl')
     * секунд, а адрес ключа — подписанная ссылка на config('skillup.video_key_ttl') секунд, привязанная к пользователю.
     * Владелец ссылки на сегмент не может скачать видео с одним токеном: прямой доступ студентов к /storage/videos/…/hls закрыт.
     * @return \Symfony\Component\HttpFoundation\Response|\Illuminate\Http\JsonResponse
     */
    public function playlist(Request $request, string $lessonId)
    {
        $lesson = Lesson::query()->with('module.course')->find($lessonId);
        if ($lesson === null || $lesson->hls_playlist_url === null) {
            return response()->json(['error' => 'Видео не найдено'], 404);
        }
        $course = $lesson->module->course;
        if (! CourseAccess::canManage($request->user(), $course) && ! CourseAccess::isEnrolled($request->user(), $course->id)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы смотреть видео'], 403);
        }
        $playlistKey = FileStorage::keyFromUrl($lesson->hls_playlist_url);
        if ($playlistKey === null || ! FileStorage::disk()->exists($playlistKey)) {
            return response()->json(['error' => 'Видео не найдено'], 404);
        }

        $dir = dirname($playlistKey);
        $keyUrl = URL::temporarySignedRoute('video.key.signed', now()->addSeconds((int) config('skillup.video_key_ttl')), ['lessonId' => $lesson->id, 'u' => $request->user()->id], false);
        $lines = [];
        foreach (preg_split('/\r?\n/', (string) FileStorage::disk()->get($playlistKey)) as $line) {
            if (strncmp($line, '#EXT-X-KEY', strlen('#EXT-X-KEY')) === 0) {
                $line = preg_replace('/URI="[^"]*"/', 'URI="'.$keyUrl.'"', $line) ?? $line;
            } elseif (strncmp($line, '#', strlen('#')) === 0) {
                // Прочие теги с URI (EXT-X-MAP, EXT-X-MEDIA…) подписываются так же: иначе при fMP4 файл остался бы без подписи.
                $line = preg_replace_callback('/URI="([^"]*)"/', fn (array $m) => 'URI="'.$this->signedAsset($dir, $m[1]).'"', $line) ?? $line;
            } elseif ($line !== '') {
                $line = $this->signedAsset($dir, $line);
            }
            $lines[] = $line;
        }

        return response(implode("\n", $lines), 200, ['Content-Type' => 'application/vnd.apple.mpegurl', 'Cache-Control' => 'no-store, private', 'X-Content-Type-Options' => 'nosniff']);
    }

    /** Подписанная ссылка на файл рядом с плейлистом; всё, что выходит за каталог (../, абсолютные адреса), превращается в пустую строку. */
    private function signedAsset(string $dir, string $relative): string
    {
        $key = FileStorage::safeKey($dir.'/'.$relative);

        return $key === null ? '' : FileLinks::signKey($key, (int) config('skillup.video_segment_ttl'));
    }

    /** Подписанная ссылка на ключ из плейлиста: без токена в заголовке, подпись привязана к пользователю и недолговечна.
     * @return \Symfony\Component\HttpFoundation\Response|\Illuminate\Http\JsonResponse */
    public function signedKey(Request $request, string $lessonId)
    {
        if (! $request->hasValidRelativeSignature()) {
            return response()->json(['error' => 'Ссылка на ключ устарела: обновите страницу'], 403);
        }
        $user = User::query()->find((string) $request->query('u'));
        $lesson = Lesson::query()->with('module.course')->find($lessonId);
        if ($user === null || $lesson === null) {
            return response()->json(['error' => 'Видео не найдено'], 404);
        }
        $course = $lesson->module->course;
        // Право проверяется заново: отчисленный студент ключ по старой ссылке не получит.
        if (! CourseAccess::canManage($user, $course) && ! CourseAccess::isEnrolled($user, $course->id)) {
            return response()->json(['error' => 'Ключ для этого видео выдан не вам'], 403);
        }

        return $this->keyResponse($lesson);
    }

    /** Ключ AES-128 для плеера: 16 байт, только записанным, владельцу курса и администратору.
     * @return \Symfony\Component\HttpFoundation\Response|\Illuminate\Http\JsonResponse */
    public function key(Request $request, string $lessonId)
    {
        $lesson = Lesson::query()->with('module.course')->find($lessonId);
        if ($lesson === null) {
            return response()->json(['error' => 'Видео не найдено'], 404);
        }
        $course = $lesson->module->course;
        if (! CourseAccess::canManage($request->user(), $course) && ! CourseAccess::isEnrolled($request->user(), $course->id)) {
            return response()->json(['error' => 'Ключ для этого видео выдан не вам'], 403);
        }

        return $this->keyResponse($lesson);
    }

    /**
     * @return \Symfony\Component\HttpFoundation\Response|\Illuminate\Http\JsonResponse
     */
    private function keyResponse(Lesson $lesson)
    {
        $key = VideoKey::query()->where('lesson_id', $lesson->id)->orderByDesc('created_at')->orderByDesc('id')->first();
        $hex = ($nullsafeVariable1 = $key) ? $nullsafeVariable1->key_hex : null;
        if ($hex === null || preg_match('/^[0-9a-f]{32}$/i', $hex) !== 1) {
            return response()->json(['error' => 'Ключ не найден'], 404);
        }

        return response(hex2bin($hex), 200, ['Content-Type' => 'application/octet-stream', 'Cache-Control' => 'no-store, private', 'X-Content-Type-Options' => 'nosniff']);
    }

    private static function iniBytes(string $value): int
    {
        $n = (int) $value;

        switch (strtolower(substr(trim($value), -1))) {
            case 'g':
                return $n * 1024 ** 3;
            case 'm':
                return $n * 1024 ** 2;
            case 'k':
                return $n * 1024;
            default:
                return $n;
        }
    }

    /** @return array{0: ?Lesson, 1: ?JsonResponse} */
    private function managed(Request $request, string $id, string $deniedMessage): array
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return [null, response()->json(['error' => 'Урок не найден'], 404)];
        }
        if (! CourseAccess::canManage($request->user(), $lesson->module->course)) {
            return [null, response()->json(['error' => $deniedMessage], 403)];
        }

        return [$lesson, null];
    }
}
