<?php

namespace App\Console\Commands;

use App\Services\Reports\ReportBuilder;
use App\Services\Reports\ReportCatalog;
use App\Services\Reports\ReportExporter;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

/**
 * Файлы отчётов для демонстрационной страницы /reports.html (ПР №16).
 *
 *   php artisan reports:generate
 *   php artisan reports:generate --from=2026-10-01 --to=2026-11-17 --reason=CODE_CHANGE
 */
class GenerateReports extends Command
{
    protected $signature = 'reports:generate
        {--from= : Начало периода, ГГГГ-ММ-ДД}
        {--to= : Конец периода, ГГГГ-ММ-ДД}
        {--reason= : Код причины представления (CODE_PERIOD, CODE_CHANGE, …)}';

    protected $description = 'Сформировать отчёты в PDF, DOCX, XLSX, CSV и ZIP, а также манифест для страницы /reports.html';

    public function handle(ReportBuilder $builder, ReportExporter $exporter): int
    {
        $timezone = (string) config('skillup.display_timezone');
        $to = $this->option('to') !== null
            ? Carbon::createFromFormat('Y-m-d', (string) $this->option('to'), $timezone)->endOfDay()
            : Carbon::now($timezone)->endOfDay();
        $from = $this->option('from') !== null
            ? Carbon::createFromFormat('Y-m-d', (string) $this->option('from'), $timezone)->startOfDay()
            : $to->copy()->subDays(29)->startOfDay();
        $reason = $this->option('reason') !== null ? (string) $this->option('reason') : null;

        $directory = public_path('reports');
        if (! is_dir($directory)) {
            mkdir($directory, 0775, true);
        }

        $manifest = [
            'generatedAt' => Carbon::now($timezone)->format('d.m.Y H:i'),
            'period' => [
                'label' => ReportCatalog::periodLabel($from, $to),
                'slug' => ReportCatalog::periodSlug($from, $to),
            ],
            'formats' => ReportCatalog::FORMATS,
            'reports' => [],
        ];

        foreach (array_keys(ReportCatalog::REPORTS) as $code) {
            $report = $builder->build($code, $from, $to, $reason);
            $files = [];
            foreach (['pdf', 'docx', 'xlsx', 'csv'] as $format) {
                $name = $exporter->fileName($report, $format);
                file_put_contents($directory.DIRECTORY_SEPARATOR.$name, $exporter->render($report, $format));
                $files[] = ['format' => $format, 'name' => $name, 'size' => (int) filesize($directory.DIRECTORY_SEPARATOR.$name)];
            }
            $zipName = $exporter->archiveName($report);
            file_put_contents($directory.DIRECTORY_SEPARATOR.$zipName, $exporter->archive($report));
            $files[] = ['format' => 'zip', 'name' => $zipName, 'size' => (int) filesize($directory.DIRECTORY_SEPARATOR.$zipName)];

            $manifest['reports'][] = [
                'code' => $code,
                'title' => $report['title'],
                'type' => $report['type'],
                'purpose' => $report['purpose'],
                'rows' => count($report['rows']),
                'totals' => $report['totals'],
                'requisites' => $report['requisites'],
                'files' => $files,
            ];

            $this->line('  '.$code.': '.count($report['rows']).' строк, файлов '.count($files));
        }

        file_put_contents(
            $directory.DIRECTORY_SEPARATOR.'manifest.json',
            (string) json_encode($manifest, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );

        $this->info('Готово: '.count($manifest['reports']).' отчёта за '.$manifest['period']['label'].' → public/reports/');

        return 0;
    }
}
