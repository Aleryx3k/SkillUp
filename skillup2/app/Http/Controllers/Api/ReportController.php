<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Audit;
use App\Services\Reports\ReportBuilder;
use App\Services\Reports\ReportCatalog;
use App\Services\Reports\ReportExporter;
use App\Services\Reports\SourceImport;
use App\Support\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;

/**
 * Отчёты (ПР №16). Весь раздел — ADMIN.
 *  GET  /v1/admin/reports                          — список отчётов, форматов и правил импорта;
 *  GET  /v1/admin/reports/{code}                   — данные отчёта (JSON для предпросмотра);
 *  GET  /v1/admin/reports/{code}/download/{format} — файл: pdf, docx, xlsx, csv, json, xml;
 *  GET  /v1/admin/reports/{code}/archive           — ZIP со всеми форматами (маска YYYYMMDD-YYYYMMDD);
 *  POST /v1/admin/reports/import                   — импорт исходных данных (CSV/JSON) с проверкой.
 */
class ReportController extends Controller
{
    private ReportBuilder $builder;

    private ReportExporter $exporter;

    private SourceImport $import;

    private Audit $audit;

    public function __construct(ReportBuilder $builder, ReportExporter $exporter, SourceImport $import, Audit $audit)
    {
        $this->builder = $builder;
        $this->exporter = $exporter;
        $this->import = $import;
        $this->audit = $audit;
    }

    public function index(Request $request): JsonResponse
    {
        [$from, $to] = $this->period($request);
        $isAdmin = $request->user() !== null && $request->user()->role === Role::ADMIN;
        $reports = [];
        foreach (array_keys(ReportCatalog::REPORTS) as $code) {
            if (! $isAdmin && $code === 'events') {
                continue;
            }
            $definition = ReportCatalog::definition($code);
            $reports[] = [
                'code' => $definition['code'],
                'title' => $definition['title'],
                'type' => $definition['type'],
                'purpose' => $definition['purpose'],
                'formats' => array_keys($definition['formats']),
            ];
        }

        return response()->json([
            'reports' => $reports,
            'period' => [
                'from' => $from->format('Y-m-d'),
                'to' => $to->format('Y-m-d'),
                'label' => ReportCatalog::periodLabel($from, $to),
            ],
            'reasons' => config('reports.reasons'),
            'import' => ['dataset' => 'enrollments', 'fields' => SourceImport::REQUIRED],
        ]);
    }

    public function show(Request $request, string $code): JsonResponse
    {
        if (! ReportCatalog::exists($code)) {
            return response()->json(['error' => 'Отчёт не найден'], 404);
        }
        if ($code === 'events' && ($request->user() === null || $request->user()->role !== Role::ADMIN)) {
            return response()->json(['error' => 'Журнал событий доступен только администратору'], 403);
        }
        [$from, $to] = $this->period($request);

        return response()->json($this->builder->build($code, $from, $to, $this->reason($request)));
    }

    /** Файл отчёта в выбранном формате. */
    public function download(Request $request, string $code, string $format)
    {
        if (! ReportCatalog::exists($code)) {
            return response()->json(['error' => 'Отчёт не найден'], 404);
        }
        if ($code === 'events' && ($request->user() === null || $request->user()->role !== Role::ADMIN)) {
            return response()->json(['error' => 'Журнал событий доступен только администратору'], 403);
        }
        if (! $this->exporter->supported($format)) {
            return response()->json(['error' => 'Формат не поддерживается: '.$format], 400);
        }
        [$from, $to] = $this->period($request);
        $report = $this->builder->build($code, $from, $to, $this->reason($request));
        $data = $this->exporter->render($report, $format);
        $this->logExport($request, $report, $format);

        return response($data, 200, [
            'Content-Type' => $this->exporter->contentType($format),
            'Content-Disposition' => 'attachment; filename="'.$this->exporter->fileName($report, $format).'"',
            'Content-Length' => (string) strlen($data),
            'X-Report-Period' => $report['period']['slug'],
        ]);
    }

    /** ZIP со всеми форматами: имя содержит период по маске YYYYMMDD-YYYYMMDD. */
    public function archive(Request $request, string $code)
    {
        if (! ReportCatalog::exists($code)) {
            return response()->json(['error' => 'Отчёт не найден'], 404);
        }
        if ($code === 'events' && ($request->user() === null || $request->user()->role !== Role::ADMIN)) {
            return response()->json(['error' => 'Журнал событий доступен только администратору'], 403);
        }
        [$from, $to] = $this->period($request);
        $report = $this->builder->build($code, $from, $to, $this->reason($request));
        $data = $this->exporter->archive($report);
        $this->logExport($request, $report, 'zip');

        return response($data, 200, [
            'Content-Type' => 'application/zip',
            'Content-Disposition' => 'attachment; filename="'.$this->exporter->archiveName($report).'"',
            'Content-Length' => (string) strlen($data),
            'X-Report-Period' => $report['period']['slug'],
        ]);
    }

    /** Импорт исходных данных для отчёта: структура и обязательные поля проверяются до записи. */
    public function import(Request $request): JsonResponse
    {
        $file = $request->file('source');
        if (! $file instanceof UploadedFile) {
            return response()->json(['error' => 'Выберите файл CSV или JSON'], 400);
        }
        $dataset = (string) $request->input('dataset', 'enrollments');
        $commit = in_array((string) $request->input('commit', '0'), ['1', 'true', 'on'], true);
        $result = $this->import->run($file->getRealPath(), $file->getClientOriginalName(), $dataset, $commit);

        if (! $result['ok']) {
            return response()->json(['error' => $result['message'], 'errors' => $result['errors']], 400);
        }
        if ($commit && $result['inserted'] > 0) {
            $user = $request->user();
            if ($user !== null) {
                $this->audit->log((string) $user->id, (string) $user->full_name, 'Импорт записей на курсы: добавлено '.$result['inserted']);
            }
        }

        return response()->json($result);
    }

    /** Период из строки запроса: ?from=YYYY-MM-DD&to=YYYY-MM-DD (по умолчанию — 30 дней). */
    private function period(Request $request): array
    {
        $timezone = (string) config('skillup.display_timezone');
        $to = $this->day((string) $request->query('to', ''), Carbon::now($timezone), $timezone)->endOfDay();
        $from = $this->day((string) $request->query('from', ''), $to->copy()->subDays(29), $timezone)->startOfDay();

        if ($from->greaterThan($to)) {
            $swap = $from;
            $from = $to->copy()->startOfDay();
            $to = $swap->copy()->endOfDay();
        }
        // Больше года за один отчёт не выгружаем: тяжёлый запрос без пользы для отчётности.
        if ($from->diffInDays($to) > 366) {
            $from = $to->copy()->subDays(366)->startOfDay();
        }

        return [$from, $to];
    }

    private function day(string $value, Carbon $fallback, string $timezone): Carbon
    {
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1) {
            return Carbon::createFromFormat('Y-m-d', $value, $timezone);
        }

        return $fallback;
    }

    /** Код причины представления: только из справочника, иначе значение по умолчанию. */
    private function reason(Request $request): ?string
    {
        $value = (string) $request->query('reason', '');
        $reasons = (array) config('reports.reasons');

        return isset($reasons[$value]) ? $value : null;
    }

    private function logExport(Request $request, array $report, string $format): void
    {
        $user = $request->user();
        if ($user === null) {
            return;
        }
        $this->audit->log(
            (string) $user->id,
            (string) $user->full_name,
            'Сформирован отчёт «'.$report['title'].'» за '.ReportCatalog::periodLabel(
                Carbon::parse($report['period']['from']),
                Carbon::parse($report['period']['to'])
            ).' ('.$format.')'
        );
    }
}
