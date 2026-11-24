<?php

namespace App\Services\Reports;

/**
 * Экспорт отчёта (ПР №16): PDF, DOCX, XLSX, CSV, JSON, XML и ZIP со всеми форматами.
 * Имя архива содержит период по маске YYYYMMDD-YYYYMMDD, внутри — файлы тех же отчётов.
 */
final class ReportExporter
{
    private ReportHtml $html;

    private OfficeWriter $office;

    public function __construct(ReportHtml $html, OfficeWriter $office)
    {
        $this->html = $html;
        $this->office = $office;
    }

    public function supported(string $format): bool
    {
        return isset(ReportCatalog::FORMATS[$format]);
    }

    /** Имя файла отчёта: report_<код>_<период>.<формат>. */
    public function fileName(array $report, string $format): string
    {
        return 'report_'.$report['code'].'_'.$report['period']['slug'].'.'.$format;
    }

    /** Имя архива по маске периода: report_<код>_YYYYMMDD-YYYYMMDD.zip. */
    public function archiveName(array $report): string
    {
        return 'report_'.$report['code'].'_'.$report['period']['slug'].'.zip';
    }

    public function contentType(string $format): string
    {
        $map = [
            'pdf' => 'application/pdf',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'csv' => 'text/csv; charset=utf-8',
            'json' => 'application/json; charset=utf-8',
            'xml' => 'application/xml; charset=utf-8',
        ];

        return $map[$format] ?? 'application/octet-stream';
    }

    public function render(array $report, string $format): string
    {
        if ($format === 'pdf') {
            return $this->html->pdf($report);
        }
        if ($format === 'docx') {
            return $this->office->docx($report);
        }
        if ($format === 'xlsx') {
            return $this->office->xlsx($report);
        }
        if ($format === 'csv') {
            return $this->csv($report);
        }
        if ($format === 'json') {
            return $this->json($report);
        }
        if ($format === 'xml') {
            return $this->xml($report);
        }

        throw new \InvalidArgumentException('Неизвестный формат отчёта: '.$format);
    }

    /** ZIP с выбранными форматами и текстом реквизитов (читается без офисного пакета). */
    public function archive(array $report, array $formats = ['pdf', 'docx', 'xlsx', 'csv']): string
    {
        $file = tempnam(sys_get_temp_dir(), 'report');
        if ($file === false) {
            throw new \RuntimeException('Не удалось создать архив отчёта');
        }
        $zip = new \ZipArchive();
        if ($zip->open($file, \ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException('Не удалось открыть архив отчёта');
        }
        foreach ($formats as $format) {
            if (! $this->supported($format)) {
                continue;
            }
            $zip->addFromString($this->fileName($report, $format), $this->render($report, $format));
        }
        $zip->addFromString('requisites_'.$report['period']['slug'].'.txt', $this->requisitesText($report));
        $zip->close();

        $data = (string) file_get_contents($file);
        @unlink($file);

        return $data;
    }

    /** Реквизиты 9–16 обычным текстом. */
    public function requisitesText(array $report): string
    {
        $lines = [$report['title'].' ('.$report['type'].' отчёт)', str_repeat('=', 48)];
        foreach ($report['requisites'] as $item) {
            $lines[] = $item['n'].'. '.$item['label'].': '.$item['value'];
        }
        $lines[] = '';
        $lines[] = 'Подпись: '.config('reports.signer.position').' ____________ / '.config('reports.signer.name').' /';

        return implode(PHP_EOL, $lines).PHP_EOL;
    }

    /** CSV: реквизиты, шапка таблицы, строки, итоги. Разделитель «;» и BOM — Excel открывает без настроек. */
    public function csv(array $report): string
    {
        $rows = [];
        $rows[] = ['Отчёт', $report['title'].' ('.$report['type'].' отчёт)'];
        foreach ($report['requisites'] as $item) {
            $rows[] = [$item['n'].'. '.$item['label'], (string) $item['value']];
        }
        $rows[] = [];
        $header = [];
        foreach ($report['columns'] as $column) {
            $header[] = $column['title'];
        }
        $rows[] = $header;
        foreach ($report['rows'] as $row) {
            $line = [];
            foreach ($report['columns'] as $column) {
                $line[] = (string) ($row[$column['key']] ?? '');
            }
            $rows[] = $line;
        }
        $rows[] = [];
        foreach ($report['totals'] as $label => $value) {
            $rows[] = [$label, (string) $value];
        }

        $handle = fopen('php://temp', 'r+');
        fwrite($handle, "\xEF\xBB\xBF");
        foreach ($rows as $row) {
            fputcsv($handle, $row, ';');
        }
        rewind($handle);
        $data = (string) stream_get_contents($handle);
        fclose($handle);

        return $data;
    }

    /** JSON: полный отчёт (реквизиты, колонки, строки, итоги) для машинной обработки. */
    public function json(array $report): string
    {
        return (string) json_encode($report, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    }

    /** XML: те же данные в машиночитаемом виде. */
    public function xml(array $report): string
    {
        $e = function ($value): string {
            return htmlspecialchars((string) $value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        };

        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n";
        $xml .= '<report code="'.$e($report['code']).'" type="'.$e($report['type']).'">'."\n";
        $xml .= '  <title>'.$e($report['title']).'</title>'."\n";
        $xml .= '  <period from="'.$e($report['period']['from']).'" to="'.$e($report['period']['to']).'"/>'."\n";
        $xml .= '  <requisites>'."\n";
        foreach ($report['requisites'] as $item) {
            $xml .= '    <requisite n="'.$e($item['n']).'" label="'.$e($item['label']).'">'.$e($item['value']).'</requisite>'."\n";
        }
        $xml .= '  </requisites>'."\n".'  <rows>'."\n";
        foreach ($report['rows'] as $row) {
            $xml .= '    <row>'."\n";
            foreach ($report['columns'] as $column) {
                $xml .= '      <'.$column['key'].'>'.$e($row[$column['key']] ?? '').'</'.$column['key'].'>'."\n";
            }
            $xml .= '    </row>'."\n";
        }
        $xml .= '  </rows>'."\n".'  <totals>'."\n";
        foreach ($report['totals'] as $label => $value) {
            $xml .= '    <total label="'.$e($label).'">'.$e($value).'</total>'."\n";
        }
        $xml .= '  </totals>'."\n".'</report>'."\n";

        return $xml;
    }
}
