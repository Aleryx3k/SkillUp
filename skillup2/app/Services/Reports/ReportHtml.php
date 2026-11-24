<?php

namespace App\Services\Reports;

use Dompdf\Dompdf;
use Dompdf\Options;

/**
 * Отчёт в виде HTML и PDF (ПР №16): печатная форма с реквизитами 9–16, табличной частью, итогами и подписью.
 * Шрифт DejaVu Sans входит в dompdf и содержит кириллицу — так же сделан PDF сертификата.
 */
final class ReportHtml
{
    public function html(array $report): string
    {
        $e = function ($value): string {
            return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        };

        $requisites = '';
        foreach ($report['requisites'] as $item) {
            $requisites .= '<tr><td class="rn">'.$e($item['n']).'.</td><td class="rl">'.$e($item['label']).'</td><td>'.$e($item['value']).'</td></tr>';
        }

        $head = '';
        foreach ($report['columns'] as $column) {
            $head .= '<th>'.$e($column['title']).'</th>';
        }

        $numeric = ['index', 'progress', 'current', 'previous', 'delta', 'avgProgress', 'completion', 'avgScore'];
        $body = '';
        foreach ($report['rows'] as $row) {
            $cells = '';
            foreach ($report['columns'] as $column) {
                $value = $row[$column['key']] ?? '';
                $class = in_array($column['key'], $numeric, true) ? ' class="num"' : '';
                $cells .= '<td'.$class.'>'.$e($value).'</td>';
            }
            $body .= '<tr>'.$cells.'</tr>';
        }
        if ($body === '') {
            $body = '<tr><td colspan="'.count($report['columns']).'" class="empty">За выбранный период данных нет</td></tr>';
        }

        $totals = '';
        foreach ($report['totals'] as $label => $value) {
            $totals .= '<span class="chip"><b>'.$e($label).':</b> '.$e($value).'</span>';
        }

        $signer = config('reports.signer.position').' ____________ / '.config('reports.signer.name').' /';

        return '<!doctype html><html lang="ru"><head><meta charset="utf-8">'
            .'<title>'.$e($report['title']).'</title><style>'
            .'@page { margin: 14mm 12mm; }'
            .'body { font-family: "DejaVu Sans", sans-serif; font-size: 9pt; color: #14152E; margin: 0; }'
            .'h1 { font-size: 15pt; margin: 0 0 2pt; color: #2F4BFF; }'
            .'.type { font-size: 9pt; color: #5B5E78; margin-bottom: 8pt; }'
            .'.purpose { font-size: 9pt; color: #474A66; margin: 0 0 8pt; }'
            .'table { width: 100%; border-collapse: collapse; }'
            .'table.req { margin-bottom: 10pt; }'
            .'table.req td { border: 0.5pt solid #DFE2F0; padding: 3pt 4pt; vertical-align: top; }'
            .'table.req td.rn { width: 16pt; color: #2F4BFF; font-weight: bold; text-align: center; }'
            .'table.req td.rl { width: 30%; background: #F2F4FB; }'
            .'h2 { font-size: 11pt; margin: 0 0 4pt; }'
            .'table.data th { background: #E8ECFF; border: 0.5pt solid #B9C3FF; padding: 3pt 4pt; text-align: left; font-size: 8.5pt; }'
            .'table.data td { border: 0.5pt solid #DFE2F0; padding: 3pt 4pt; }'
            .'table.data td.num { text-align: right; }'
            .'table.data tr:nth-child(even) td { background: #FAFBFF; }'
            .'td.empty { text-align: center; color: #5B5E78; padding: 8pt; }'
            .'.totals { margin-top: 8pt; }'
            .'.chip { display: inline-block; margin: 0 10pt 4pt 0; padding: 2pt 6pt; border-radius: 6pt; background: #F2F4FB; font-size: 8.5pt; }'
            .'.sign { margin-top: 16pt; font-size: 9pt; }'
            .'.foot { margin-top: 10pt; font-size: 7.5pt; color: #5B5E78; }'
            .'</style></head><body>'
            .'<h1>'.$e($report['title']).'</h1>'
            .'<div class="type">Тип отчёта: '.$e($report['type']).' · сформирован '.$e($report['requisites'][4]['value'] ?? '').'</div>'
            .'<p class="purpose">'.$e($report['purpose']).'</p>'
            .'<table class="req">'.$requisites.'</table>'
            .'<h2>Табличная часть отчёта</h2>'
            .'<table class="data"><thead><tr>'.$head.'</tr></thead><tbody>'.$body.'</tbody></table>'
            .'<div class="totals">'.$totals.'</div>'
            .'<div class="sign">'.$e($signer).'</div>'
            .'<div class="foot">'.mb_substr((string) config('reports.organization'), 0, 120).' · '.mb_substr((string) config('reports.unit'), 0, 120)
            .' · '.mb_substr((string) config('reports.url'), 0, 120).'</div>'
            .'</body></html>';
    }

    /** PDF через dompdf: те же данные, что в HTML-форме. */
    public function pdf(array $report): string
    {
        $dir = storage_path('app/dompdf');
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $options = new Options;
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('isRemoteEnabled', false);
        $options->set('isPhpEnabled', false);
        $options->set('fontDir', $dir);
        $options->set('fontCache', $dir);
        $options->set('tempDir', $dir);
        $options->set('chroot', [$dir]);

        $pdf = new Dompdf($options);
        $pdf->loadHtml($this->html($report), 'UTF-8');
        $pdf->setPaper('A4', 'portrait');
        $pdf->render();

        return (string) $pdf->output();
    }
}
