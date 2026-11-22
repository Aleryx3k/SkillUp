<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\Certificate;
use App\Models\Enrollment;
use App\Services\Audit;
use App\Services\CertificatePdf;
use App\Services\FileStorage;
use App\Support\Camel;
use App\Support\Sql;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

/**
 * Сертификаты (backend/src/routes/api.ts: POST /courses/:id/certificate, GET /certificates, GET /certificates/verify/:code).
 * Отличия от Node: два сертификата на одну пару студент/курс при параллельных запросах невозможны (защищено
 * уникальным индексом UNIQUE(user_id, course_id) без удерживания блокировки БД во время рендеринга PDF);
 * PDF с кириллицей и QR; файл удаляется, если строку сохранить не удалось;
 * список — новые первыми; публичная проверка ограничена по частоте (R11).
 */
class CertificateController extends Controller
{
    /**
     * @readonly
     */
    private Audit $audit;
    /**
     * @readonly
     */
    private CertificatePdf $pdf;
    public function __construct(Audit $audit, CertificatePdf $pdf)
    {
        $this->audit = $audit;
        $this->pdf = $pdf;
    }

    public function issue(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $enrollment = Enrollment::query()->where('user_id', $user->id)->where('course_id', $id)->with('course')->first();
        if ($enrollment === null) {
            return response()->json(['error' => 'Вы не записаны на курс'], 404);
        }
        if ($enrollment->progress < 100) {
            return response()->json(['error' => 'Курс ещё не завершён'], 400);
        }

        // Быстрая проверка: если сертификат уже выдан, возвращаем его без блокировок;
        // если файл PDF на диске отсутствует, восстанавливаем его по сохранённым данным.
        $existing = Certificate::query()->where('user_id', $user->id)->where('course_id', $enrollment->course_id)->first();
        if ($existing !== null) {
            $this->ensurePdfFileExists($existing, $user->full_name, $enrollment->course->title);

            return response()->json(Camel::keys($existing->toArray()));
        }

        // Генерация PDF (Dompdf + QR) и запись на диск выполняются ВНЕ транзакции и без lockForUpdate(),
        // чтобы медленный рендеринг не удерживал блокировки строк в БД.
        $code = CertificatePdf::newCode();
        // Имя файла — по коду проверки: пара userId-courseId позволяла бы без токена узнавать, закончил ли студент курс.
        $key = "certs/{$code}.pdf";
        $issuedAt = now('UTC');
        FileStorage::disk()->put($key, $this->pdf->render($user->full_name, $enrollment->course->title, $code, $issuedAt));

        $created = false;
        try {
            $certificate = (new Certificate)->forceFill([
                'user_id' => $user->id,
                'course_id' => $enrollment->course_id,
                'certificate_code' => $code,
                'issued_at' => $issuedAt,
                'pdf_s3_url' => FileStorage::url($key),
                'student_name' => $user->full_name,
                'course_title' => $enrollment->course->title,
            ]);
            $certificate->save();
            $certificate = $certificate->refresh();
            $created = true;
        } catch (QueryException $e) {
            FileStorage::delete($key); // удаляем лишний файл при гонке или ошибке БД
            if (Sql::isUniqueViolation($e)) {
                $existing = Certificate::query()->where('user_id', $user->id)->where('course_id', $enrollment->course_id)->first();
                if ($existing !== null) {
                    $this->ensurePdfFileExists($existing, $user->full_name, $enrollment->course->title);

                    return response()->json(Camel::keys($existing->toArray()));
                }
            }
            throw $e;
        } catch (Throwable $e) {
            FileStorage::delete($key); // файл без строки в базе был бы сиротой
            throw $e;
        }

        if ($created) {
            $this->audit->log($user->id, $user->full_name, "Выдан сертификат: «{$enrollment->course->title}»");
        }

        return response()->json(Camel::keys($certificate->toArray()));
    }

    private function ensurePdfFileExists(Certificate $certificate, string $fallbackStudentName, string $fallbackCourseTitle): void
    {
        $existingKey = FileStorage::keyFromUrl($certificate->pdf_s3_url) ?: "certs/{$certificate->certificate_code}.pdf";
        if (! FileStorage::disk()->exists($existingKey)) {
            $studentName = $certificate->student_name ?? $fallbackStudentName;
            $courseTitle = $certificate->course_title ?? $fallbackCourseTitle;
            $issuedAt = $certificate->issued_at ?? now('UTC');
            FileStorage::disk()->put($existingKey, $this->pdf->render($studentName, $courseTitle, $certificate->certificate_code, $issuedAt));
        }
    }

    public function index(Request $request): JsonResponse
    {
        $items = Certificate::query()->where('user_id', $request->user()->id)
            ->with('course:id,title')->orderByDesc('issued_at')->orderByDesc('id')->limit(500)->get();

        return response()->json($items->map(function (Certificate $c) {
            $data = Camel::keys($c->toArray());
            $data['course'] = ['title' => $c->course->title]; // как select: { title: true }

            return $data;
        })->all());
    }

    /** Публичная проверка по коду: без токена, код сравнивается точно (колонка с бинарной сверкой). */
    public function verify(string $code): JsonResponse
    {
        $cert = Certificate::query()->where('certificate_code', $code)->with(['course:id,title', 'user:id,full_name'])->first();
        if ($cert === null || ! hash_equals($cert->certificate_code, $code)) {
            return response()->json(['error' => 'Сертификат не найден'], 404);
        }

        return response()->json([
            'valid' => true,
            // Как напечатано в PDF при выдаче; у старых сертификатов (до снимка) — текущие значения.
            'student' => $cert->student_name ?? $cert->user->full_name,
            'course' => $cert->course_title ?? $cert->course->title,
            'issuedAt' => ApiDate::format($cert->issued_at),
        ]);
    }
}
