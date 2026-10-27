<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Material;
use App\Services\FileLinks;
use App\Services\FileStorage;
use App\Support\Camel;
use App\Support\CourseAccess;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Материалы урока (backend/src/routes/materials.ts). Отличия от Node (D2): загружает и удаляет владелец курса или
 * администратор (R5); список — записанным, владельцу и администратору (R7); урок проверяется до записи файла;
 * слишком большой файл — 413, а не 500; тип берётся из самого файла, а не из заголовка клиента; ссылка подписанная.
 */
class MaterialController extends Controller
{
    private const MAX_FILE = 512 * 1024 * 1024;

    public function index(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        $course = $lesson->module->course;
        if (! CourseAccess::canManage($request->user(), $course) && ! CourseAccess::isEnrolled($request->user(), $course->id)) {
            return response()->json(['error' => 'Запишитесь на курс, чтобы увидеть материалы'], 403);
        }

        $items = Material::query()->where('lesson_id', $id)->orderByDesc('created_at')->orderByDesc('id')->get();

        return response()->json($items->map(fn (Material $m) => self::payload($m))->all());
    }

    public function store(Request $request, string $id): JsonResponse
    {
        $lesson = Lesson::query()->with('module.course')->find($id);
        if ($lesson === null) {
            return response()->json(['error' => 'Урок не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $lesson->module->course)) {
            return response()->json(['error' => 'Загружать материалы может владелец курса или администратор'], 403);
        }

        $file = $request->file('file');
        if ($file === null || is_array($file)) {
            return response()->json(['error' => 'Файл не загружен'], 400);
        }
        if ($error = FileStorage::rejection($file, self::MAX_FILE)) {
            return response()->json(['error' => $error], $error === 'Файл слишком большой' ? 413 : 400);
        }

        // Название: из поля формы (строка запроса игнорируется) или имя файла, как в Node.
        $title = $request->request->get('title');
        $title = is_string($title) ? Text::trim($title) : '';
        $title = $title !== '' ? $title : basename(str_replace('\\', '/', $file->getClientOriginalName()));
        if (! Text::valid($title)) {
            return response()->json(['error' => 'Название содержит недопустимые символы'], 400);
        }
        if (mb_strlen($title) > 255) {
            return response()->json(['error' => 'Название материала — не длиннее 255 символов'], 400);
        }

        $size = $file->getSize();
        // Тип — по содержимому; для крошечных файлов, где определение не работает, — заявленный клиентом.
        $mime = $file->getMimeType();
        if (! $mime || $mime === 'application/octet-stream') {
            $mime = preg_match('#^[a-z0-9.+-]+/[a-z0-9.+-]+$#i', (string) $file->getClientMimeType()) === 1 ? $file->getClientMimeType() : 'application/octet-stream';
        }
        $key = FileStorage::put($file, 'materials');
        try {
            $material = (new Material)->forceFill([
                'lesson_id' => $lesson->id, 'title' => $title, 'file_url' => FileStorage::url($key), 'mime_type' => mb_substr($mime, 0, 128), 'size_bytes' => $size,
            ]);
            $material->save();
        } catch (Throwable $e) {
            FileStorage::delete($key); // без строки в базе файл стал бы сиротой
            throw $e;
        }

        return response()->json(self::payload($material->refresh()));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $material = Material::query()->with('lesson.module.course')->find($id);
        if ($material === null) {
            return response()->json(['error' => 'Материал не найден'], 404);
        }
        if (! CourseAccess::canManage($request->user(), $material->lesson->module->course)) {
            return response()->json(['error' => 'Удалять материалы может владелец курса или администратор'], 403);
        }

        $key = FileStorage::keyFromUrl($material->file_url);
        $material->delete();
        // Файл — после того как строка удалена: при сбое ничего не потеряно.
        if ($key !== null && strncmp($key, 'materials/', strlen('materials/')) === 0) {
            FileStorage::delete($key);
        }

        return response()->json(['ok' => true]);
    }

    private static function payload(Material $m): array
    {
        $data = Camel::keys($m->toArray());
        $data['fileUrl'] = FileLinks::sign($data['fileUrl'] ?? null);

        return $data;
    }
}
