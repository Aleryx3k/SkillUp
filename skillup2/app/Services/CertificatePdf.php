<?php

namespace App\Services;

use Dompdf\Dompdf;
use Dompdf\Options;
use Endroid\QrCode\Builder\Builder;
use Illuminate\Support\Carbon;

/**
 * PDF-сертификат (аналог backend/src/services/certificateGenerator.ts): A4 альбомная, рамка, ФИО, курс, код проверки
 * и дата, плюс QR-код со ссылкой на страницу проверки. Шрифт DejaVu Sans входит в dompdf и содержит кириллицу
 * (в Node шрифт не задавался, и кириллица в PDFKit не проверялась). Текст и размеры шрифтов слегка отличаются от Node
 * («прошёл(а)» вместо «прошел(а)»), QR — новая возможность.
 */
final class CertificatePdf
{
    /** Код проверки: 8 случайных байт в hex верхнего регистра (16 символов), как в Node. */
    public static function newCode(): string
    {
        return strtoupper(bin2hex(random_bytes(8)));
    }

    /** Содержимое PDF. Все подставляемые значения экранируются: ФИО и название курса вводят пользователи. */
    public function render(string $student, string $course, string $code, Carbon $issuedAt): string
    {
        $dir = storage_path('app/dompdf');
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $options = new Options;
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('isRemoteEnabled', false);   // ни сети, ни чужих файлов из разметки
        $options->set('isPhpEnabled', false);
        $options->set('fontDir', $dir);
        $options->set('fontCache', $dir);
        $options->set('tempDir', $dir);
        $options->set('chroot', [$dir]);

        // QR ведёт на страницу проверки фронтенда, она читает ?code= и сама спрашивает публичный API (/v1/certificates/verify/<код>).
        $baseUrl = (string) (config('skillup.public_url') ?: config('app.url') ?: config('skillup.cors_origin'));
        $verifyUrl = rtrim($baseUrl, '/').'/verify?code='.rawurlencode($code);
        $qr = Builder::create()->data($verifyUrl)->size(150)->margin(4)->build()->getDataUri();
        $date = $issuedAt->copy()->setTimezone((string) config('skillup.display_timezone'))->format('d.m.Y');
        $e = fn (string $v) => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        // Размер шрифта уменьшается с длиной строки: максимальные 255 символов в ФИО и названии умещаются на одной странице.
        $size = fn (string $v, int $normal) => max(9, (int) round($normal * min(1, 38 / max(1, mb_strlen($v)) + 0.0)));
        $nameSize = $size($student, 26);
        $courseSize = $size($course, 20);

        $html = <<<HTML
<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
@page { margin: 0 }
html, body { height: 595pt; overflow: hidden }
body { margin: 0; font-family: 'DejaVu Sans', sans-serif; text-align: center; color: #111827 }
.outer { position: absolute; left: 20pt; top: 20pt; right: 20pt; bottom: 20pt; border: 4pt solid #2563EB }
.inner { position: absolute; left: 30pt; top: 30pt; right: 30pt; bottom: 30pt; border: 1pt solid #1E3A8A }
h1 { font-size: 36pt; color: #1E3A8A; margin: 90pt 0 0 0 }
.sub { font-size: 14pt; color: #4B5563; margin-top: 10pt }
.name { margin: 55pt 50pt 0 50pt; max-height: 80pt; overflow: hidden; word-wrap: break-word }
.line { font-size: 14pt; color: #374151; margin-top: 30pt }
.course { color: #2563EB; margin: 14pt 50pt 0 50pt; max-height: 110pt; overflow: hidden; word-wrap: break-word }
.meta { position: absolute; left: 50pt; bottom: 46pt; text-align: left; font-size: 9pt; color: #6B7280 }
.qr { position: absolute; right: 50pt; bottom: 40pt }
</style></head><body>
<div class="outer"></div><div class="inner"></div>
<h1>СЕРТИФИКАТ</h1>
<div class="sub">ОБ УСПЕШНОМ ОКОНЧАНИИ КУРСА</div>
<div class="name" style="font-size: {$nameSize}pt">{$e($student)}</div>
<div class="line">Успешно прошёл(а) программу обучения:</div>
<div class="course" style="font-size: {$courseSize}pt">«{$e($course)}»</div>
<div class="meta">Код проверки: {$e($code)}<br>Дата выдачи: {$e($date)}</div>
<img class="qr" src="{$qr}" width="90" height="90">
</body></html>
HTML;

        $pdf = new Dompdf($options);
        $pdf->loadHtml($html, 'UTF-8');
        $pdf->setPaper('A4', 'landscape');
        $pdf->render();

        return (string) $pdf->output();
    }
}
