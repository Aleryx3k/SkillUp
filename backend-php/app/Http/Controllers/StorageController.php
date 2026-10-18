<?php

namespace App\Http\Controllers;

use App\Models\AssignmentSubmission;
use App\Models\Material;
use App\Models\User;
use App\Services\FileLinks;
use App\Services\FileStorage;
use App\Support\CourseAccess;
use App\Support\JwtTokens;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Раздача файлов `/storage/<ключ>` (закрывает R4 из docs/PHP_DESIGN.md: в Node файлы не отдавались вовсе).
 *  - сертификаты (`certificates/…`, `certs/…`) открыты для публичной проверки по коду, как в Node;
 *  - остальное — по подписанной ссылке (её выдаёт API тем, у кого есть право) или по токену в заголовке
 *    Authorization с проверкой прав: материал — записанный, владелец курса, администратор; сдача — её автор,
 *    владелец курса, администратор; прочее (видео, записи — блоки 2.8–2.9) — только администратор.
 * Отдача потоковая, с поддержкой Range (нужна видеоплееру).
 */
class StorageController extends Controller
{
    private const PUBLIC_PREFIXES = ['certificates/', 'certs/'];
    /** Типы, которые безопасно показывать в браузере; всё остальное (html, svg, js…) уходит как вложение. */
    private const INLINE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf', 'text/plain'];

    public function show(Request $request, string $path): Response|JsonResponse
    {
        $key = FileStorage::safeKey($path);
        if ($key === null) {
            return response()->json(['error' => 'Файл не найден'], 404);
        }

        $public = collect(self::PUBLIC_PREFIXES)->contains(fn ($p) => str_starts_with($key, $p));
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
        $mime = FileStorage::disk()->mimeType($key) ?: 'application/octet-stream';
        $inline = in_array($mime, self::INLINE_TYPES, true) || str_starts_with($mime, 'video/') || str_starts_with($mime, 'audio/');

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
        if ($user->role === 'ADMIN') {
            return true;
        }
        $url = FileStorage::url($key);

        if (str_starts_with($key, 'materials/')) {
            $course = Material::query()->where('file_url', $url)->first()?->lesson?->module?->course;

            return $course !== null && (CourseAccess::canManage($user, $course) || CourseAccess::isEnrolled($user, $course->id));
        }
        if (str_starts_with($key, 'recordings/')) {
            $webinar = \App\Models\Webinar::query()->where('recording_s3_key', $key)->first();

            return $webinar !== null && ($webinar->teacher_id === $user->id || CourseAccess::isEnrolled($user, $webinar->course_id));
        }
        if (str_starts_with($key, 'submissions/')) {
            $submission = AssignmentSubmission::query()->where('file_url', $url)->first();
            if ($submission === null) {
                return false;
            }

            return $submission->student_id === $user->id || CourseAccess::canManage($user, $submission->assignment->lesson->module->course);
        }

        return false;
    }
}
