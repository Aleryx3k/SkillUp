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
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Сертификаты (backend/src/routes/api.ts: POST /courses/:id/certificate, GET /certificates, GET /certificates/verify/:code).
 * Отличия от Node: два сертификата на одну пару студент/курс при параллельных запросах невозможны (запись на курс
 * блокируется на время выдачи); PDF с кириллицей и QR; файл удаляется, если строку сохранить не удалось;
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

        $created = false;
        $certificate = DB::transaction(function () use ($user, $enrollment, &$created) {
            // Блокировка записи на курс: параллельные запросы выдают сертификат один раз.
            Enrollment::query()->whereKey($enrollment->id)->lockForUpdate()->first();
            $existing = Certificate::query()->where('user_id', $user->id)->where('course_id', $enrollment->course_id)->first();
            if ($existing !== null) {
                return $existing;
            }

            $code = CertificatePdf::newCode();
            // Имя файла — по коду проверки: пара userId-courseId позволяла бы без токена узнавать, закончил ли студент курс.
            $key = "certs/{$code}.pdf";
            FileStorage::disk()->put($key, $this->pdf->render($user->full_name, $enrollment->course->title, $code, now('UTC')));
            try {
                $cert = (new Certificate)->forceFill([
                    'user_id' => $user->id, 'course_id' => $enrollment->course_id, 'certificate_code' => $code, 'pdf_s3_url' => FileStorage::url($key),
                    'student_name' => $user->full_name, 'course_title' => $enrollment->course->title,
                ]);
                $cert->save();
            } catch (Throwable $e) {
                FileStorage::delete($key); // файл без строки в базе был бы сиротой
                throw $e;
            }
            $created = true;

            return $cert->refresh();
        });

        if ($created) {
            $this->audit->log($user->id, $user->full_name, "Выдан сертификат: «{$enrollment->course->title}»");
        }

        return response()->json(Camel::keys($certificate->toArray()));
    }

    public function index(Request $request): JsonResponse
    {
        $items = Certificate::query()->where('user_id', $request->user()->id)
            ->with('course:id,title')->orderByDesc('issued_at')->orderByDesc('id')->get();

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
