<?php

namespace App\Http\Controllers;

use App\Models\AssignmentSubmission;
use App\Models\Material;
use App\Models\User;
use App\Services\FileLinks;
use App\Services\FileStorage;
use App\Support\CourseAccess;
use App\Support\JwtTokens;
use App\Support\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Раздача файлов `/storage/<ключ>` (закрывает R4 из docs/PHP_DESIGN.md: в Node файлы не отдавались вовсе).
 *  - сертификаты (`certificates/…`, `certs/…`) открыты для публичной проверки по коду, как в Node;
 *  - остальное — по подписанной ссылке (её выдаёт API тем, у кого есть право) или по токену в заголовке
 *    Authorization с проверкой прав: материал — записанный, владелец курса, администратор; сдача — её автор,
 *    владелец курса, администратор; видео урока — записанный, владелец курса, администратор; прочее — только администратор.
 * Отдача потоковая, с поддержкой Range (нужна видеоплееру).
 */
class StorageController extends Controller
{
    private const PUBLIC_PREFIXES = ['certificates/', 'certs/', 'avatars/'];
    /** Типы, которые безопасно показывать в браузере; всё остальное (html, svg, js…) уходит как вложение. */
    private const INLINE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf', 'text/plain', 'text/vtt', 'application/vnd.apple.mpegurl'];

    /** Типы, которые плееру нужны точно (по содержимому они определяются как text/plain или octet-stream). */
    private const MIME_OVERRIDES = ['m3u8' => 'application/vnd.apple.mpegurl', 'ts' => 'video/mp2t', 'vtt' => 'text/vtt'];

    /**
     * @return \Symfony\Component\HttpFoundation\Response|\Illuminate\Http\JsonResponse
     */
    public function show(Request $request, string $path)
    {
        $key = FileStorage::safeKey($path);
        if ($key === null) {
            return response()->json(['error' => 'Файл не найден'], 404);
        }

        $public = collect(self::PUBLIC_PREFIXES)->contains(fn ($p) => strncmp($key, $p, strlen($p)) === 0);
        if (! $public && ! FileLinks::hasValidSignature($request)) {
            $denied = $this->authorize($request, $key);
            if ($denied !== null) {
                return $denied;
            }
        }

        if (! FileStorage::isLocal()) {
            // S3: доступ уже проверен выше, дальше клиент забирает файл напрямую по короткой подписанной ссылке.
            if (! FileStorage::disk()->exists($key)) {
                return response()->json(['error' => 'Файл не найден'], 404);
            }

            return redirect()->away(FileStorage::disk()->temporaryUrl($key, now()->addMinutes(5)));
        }
        $file = FileStorage::disk()->path($key);
        if (! is_file($file)) { // каталог или отсутствующий файл
            return response()->json(['error' => 'Файл не найден'], 404);
        }
        $mime = self::MIME_OVERRIDES[strtolower(pathinfo($key, PATHINFO_EXTENSION))] ?? (FileStorage::disk()->mimeType($key) ?: 'application/octet-stream');
        $inline = in_array($mime, self::INLINE_TYPES, true) || strncmp($mime, 'video/', strlen('video/')) === 0 || strncmp($mime, 'audio/', strlen('audio/')) === 0;

        $response = new BinaryFileResponse($file, 200, [
            'Content-Type' => $mime,
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => $public ? 'public, max-age=3600' : 'private, max-age=300',
        ], false, null, true, true);
        $response->setContentDisposition($inline ? 'inline' : 'attachment', basename($key), 'file');

        return $response;
    }

    /** null — доступ разрешён, иначе готовый ответ с отказом. */
    private function authorize(Request $request, string $key): ?JsonResponse
    {
        $parts = explode(' ', (string) $request->header('Authorization', ''));
        $token = $parts[1] ?? '';
        if ($token === '' && $request->query->has('signature')) {
            return response()->json(['error' => 'Ссылка на файл устарела или повреждена: обновите страницу'], 403);
        }
        if ($token === '') {
            return response()->json(['error' => 'Доступ к файлам разрешён только авторизованным пользователям (просмотр HLS/DRM)'], 401);
        }
        $claims = app(JwtTokens::class)->decode($token);
        if ($claims === null || empty($claims->id) || ! is_string($claims->id) || ! empty($claims->pending2fa)) {
            return response()->json(['error' => 'Недействительный токен'], 403);
        }
        $user = User::query()->find($claims->id);
        if ($user === null) {
            return response()->json(['error' => 'Пользователь не найден'], 403);
        }

        return $this->mayRead($user, $key) ? null : response()->json(['error' => 'Нет доступа к файлу'], 403);
    }

    private function mayRead(User $user, string $key): bool
    {
        if ($user->role === Role::ADMIN) {
            return true;
        }
        $url = FileStorage::url($key);

        if (strncmp($key, 'materials/', strlen('materials/')) === 0) {
            // Материал → урок → модуль → курс: связи грузятся одним запросом, а не тремя ленивыми.
            $material = Material::query()->with('lesson.module.course')->where('file_url', $url)->first();
            $lesson = $material === null ? null : $material->lesson;
            $module = $lesson === null ? null : $lesson->module;
            $course = $module === null ? null : $module->course;

            return $course !== null && CourseAccess::canAccess($user, $course);
        }
        if (strncmp($key, 'videos/', strlen('videos/')) === 0) {
            // videos/<урок>/<файл>: HLS и субтитры — записанным, владельцу и администратору; исходник — им же, но только пока
            // у урока нет защищённого HLS (иначе шифрование обходилось бы скачиванием исходника).
            $lesson = \App\Models\Lesson::query()->with('module.course')->find(explode('/', $key)[1] ?? '');
            $module = $lesson === null ? null : $lesson->module;
            $course = $module === null ? null : $module->course;
            if ($lesson === null || $course === null) {
                return false;
            }
            if (CourseAccess::canManage($user, $course)) {
                return true;
            }
            // Сегменты HLS студент получает только по подписанным ссылкам из плейлиста (/v1/videos/<урок>/playlist.m3u8):
            // с одним лишь токеном их не скачать напрямую.
            if (preg_match('#^videos/[^/]+/hls[^/]*/#', $key) === 1) {
                return false;
            }
            $isSource = $lesson->video_s3_key === $key;
            if ($isSource && $lesson->hls_playlist_url !== null) {
                return false;
            }

            return CourseAccess::isEnrolled($user, $course->id);
        }
        if (strncmp($key, 'recordings/', strlen('recordings/')) === 0) {
            $webinar = \App\Models\Webinar::query()->with('course')->where('recording_s3_key', $key)->first();
            if ($webinar === null) {
                return false;
            }
            if ($webinar->teacher_id === $user->id) {
                return true;
            }
            $course = $webinar->course;
            if ($course !== null && CourseAccess::canManage($user, $course)) {
                return true;
            }

            return $webinar->course_id !== null && CourseAccess::isEnrolled($user, $webinar->course_id);
        }
        if (strncmp($key, 'submissions/', strlen('submissions/')) === 0) {
            $submission = AssignmentSubmission::query()->with('assignment.lesson.module.course')->where('file_url', $url)->first();
            if ($submission === null) {
                return false;
            }
            if ($submission->student_id === $user->id) {
                return true;
            }
            $assignment = $submission->assignment;
            $lesson = $assignment === null ? null : $assignment->lesson;
            $module = $lesson === null ? null : $lesson->module;
            $course = $module === null ? null : $module->course;

            return $course !== null && CourseAccess::canManage($user, $course);
        }

        return false;
    }
}
