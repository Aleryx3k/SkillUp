<?php

namespace App\Services\Reports;

use RuntimeException;
use ZipArchive;

/**
 * Офисные форматы отчёта (ПР №16): DOCX и XLSX собираются как OOXML-архивы средствами ZipArchive,
 * без сторонних библиотек (в проекте их нет). Оба файла открываются Word/Excel и содержат
 * реквизиты 9–16, табличную часть, итоги и подпись.
 */
final class OfficeWriter
{
    public function docx(array $report): string
    {
        $body = $this->p($report['title'].' ('.$report['type'].' отчёт)', true, 30);
        $body .= $this->p((string) $report['purpose'], false, 18);
        $body .= $this->p('Обязательные реквизиты отчёта', true, 22);

        $requisites = [];
        foreach ($report['requisites'] as $item) {
            $requisites[] = [$item['n'].'. '.$item['label'], (string) $item['value']];
        }
        $body .= $this->tbl(['Реквизит', 'Значение'], $requisites, [2600, 6500]);

        $body .= $this->p('Табличная часть отчёта', true, 22);
        $header = [];
        $widths = [];
        foreach ($report['columns'] as $column) {
            $header[] = $column['title'];
            $widths[] = (int) round($column['width'] * 105);
        }
        $rows = [];
        foreach ($report['rows'] as $row) {
            $line = [];
            foreach ($report['columns'] as $column) {
                $line[] = $row[$column['key']] ?? '';
            }
            $rows[] = $line;
        }
        if ($rows === []) {
            $rows[] = array_fill(0, count($header), 'За выбранный период данных нет');
        }
        $body .= $this->tbl($header, $rows, $widths);

        foreach ($report['totals'] as $label => $value) {
            $body .= $this->p($label.': '.$value, true, 18);
        }
        $body .= $this->p('', false, 14);
        $body .= $this->p(config('reports.signer.position').' ____________ / '.config('reports.signer.name').' /', false, 18);
        $body .= $this->p(config('reports.organization').', '.config('reports.unit').' · '.config('reports.url'), false, 16);

        $document = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
            .$body
            .'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1134"/></w:sectPr>'
            .'</w:body></w:document>';

        return $this->zip([
            '[Content_Types].xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                .'<Default Extension="xml" ContentType="application/xml"/>'
                .'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
                .'</Types>',
            '_rels/.rels' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
                .'</Relationships>',
            'word/document.xml' => $document,
        ]);
    }

    public function xlsx(array $report): string
    {
        $matrix = [[$report['title'].' ('.$report['type'].' отчёт)']];
        foreach ($report['requisites'] as $item) {
            $matrix[] = [$item['n'].'. '.$item['label'], (string) $item['value']];
        }
        $matrix[] = [];

        $header = [];
        foreach ($report['columns'] as $column) {
            $header[] = $column['title'];
        }
        $matrix[] = $header;
        foreach ($report['rows'] as $row) {
            $line = [];
            foreach ($report['columns'] as $column) {
                $line[] = $row[$column['key']] ?? '';
            }
            $matrix[] = $line;
        }
        $matrix[] = [];
        foreach ($report['totals'] as $label => $value) {
            $matrix[] = [$label, $value];
        }

        $sheetData = '';
        foreach ($matrix as $index => $cells) {
            $rowNumber = $index + 1;
            $sheetData .= '<row r="'.$rowNumber.'">';
            foreach (array_values($cells) as $position => $value) {
                $ref = $this->column($position + 1).$rowNumber;
                if (is_int($value) || is_float($value)) {
                    $sheetData .= '<c r="'.$ref.'"><v>'.$value.'</v></c>';
                } elseif ($value === '' || $value === null) {
                    continue;
                } else {
                    $sheetData .= '<c r="'.$ref.'" t="inlineStr"><is><t xml:space="preserve">'.$this->e((string) $value).'</t></is></c>';
                }
            }
            $sheetData .= '</row>';
        }

        $cols = '<cols>';
        foreach ($report['columns'] as $position => $column) {
            $cols .= '<col min="'.($position + 1).'" max="'.($position + 1).'" width="'.$column['width'].'" customWidth="1"/>';
        }
        $cols .= '</cols>';

        $sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .$cols.'<sheetData>'.$sheetData.'</sheetData></worksheet>';

        return $this->zip([
            '[Content_Types].xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                .'<Default Extension="xml" ContentType="application/xml"/>'
                .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
                .'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
                .'</Types>',
            '_rels/.rels' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
                .'</Relationships>',
            'xl/workbook.xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
                .'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
                .'<sheets><sheet name="Отчёт" sheetId="1" r:id="rId1"/></sheets></workbook>',
            'xl/_rels/workbook.xml.rels' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
                .'</Relationships>',
            'xl/worksheets/sheet1.xml' => $sheet,
        ]);
    }

    /** OOXML-архив из набора частей. */
    private function zip(array $parts): string
    {
        $file = tempnam(sys_get_temp_dir(), 'ooxml');
        if ($file === false) {
            throw new RuntimeException('Не удалось создать временный файл для отчёта');
        }
        $zip = new ZipArchive();
        if ($zip->open($file, ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Не удалось открыть архив отчёта');
        }
        foreach ($parts as $name => $content) {
            $zip->addFromString($name, $content);
        }
        $zip->close();
        $data = (string) file_get_contents($file);
        @unlink($file);

        return $data;
    }

    /** Абзац Word. */
    private function p(string $text, bool $bold = false, int $size = 20): string
    {
        return '<w:p><w:r><w:rPr>'.($bold ? '<w:b/>' : '').'<w:sz w:val="'.$size.'"/><w:szCs w:val="'.$size.'"/></w:rPr>'
            .'<w:t xml:space="preserve">'.$this->e($text).'</w:t></w:r></w:p>';
    }

    /** Таблица Word: рамки, заливка заголовка, ширины колонок. */
    private function tbl(array $header, array $rows, array $widths): string
    {
        $grid = '<w:tblGrid>';
        foreach ($widths as $width) {
            $grid .= '<w:gridCol w:w="'.max(400, (int) $width).'"/>';
        }
        $grid .= '</w:tblGrid>';

        $borders = '<w:tblBorders>';
        foreach (['top', 'left', 'bottom', 'right', 'insideH', 'insideV'] as $side) {
            $borders .= '<w:'.$side.' w:val="single" w:sz="4" w:space="0" w:color="DFE2F0"/>';
        }
        $borders .= '</w:tblBorders>';

        $out = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>'.$borders.'</w:tblPr>'.$grid;
        $out .= $this->tr($header, true, $widths);
        foreach ($rows as $row) {
            $out .= $this->tr($row, false, $widths);
        }

        return $out.'</w:tbl>';
    }

    /** Строка таблицы: недостающие ячейки добиваются пустыми, иначе Word считает таблицу битой. */
    private function tr(array $cells, bool $header, array $widths): string
    {
        $values = array_values($cells);
        $out = '<w:tr>'.($header ? '<w:trPr><w:tblHeader/></w:trPr>' : '');
        foreach ($values as $index => $value) {
            $width = max(400, (int) ($widths[$index] ?? 1200));
            $shade = $header ? '<w:shd w:val="clear" w:color="auto" w:fill="E8ECFF"/>' : '';
            $out .= '<w:tc><w:tcPr><w:tcW w:w="'.$width.'" w:type="dxa"/>'.$shade.'</w:tcPr>'
                .'<w:p><w:r><w:rPr>'.($header ? '<w:b/>' : '').'<w:sz w:val="16"/></w:rPr>'
                .'<w:t xml:space="preserve">'.$this->e((string) $value).'</w:t></w:r></w:p></w:tc>';
        }
        for ($i = count($values); $i < count($widths); $i++) {
            $out .= '<w:tc><w:tcPr><w:tcW w:w="'.max(400, (int) $widths[$i]).'" w:type="dxa"/></w:tcPr><w:p/></w:tc>';
        }

        return $out.'</w:tr>';
    }

    private function e(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    /** Номер колонки → буква: 1 → A, 27 → AA. */
    private function column(int $number): string
    {
        $name = '';
        while ($number > 0) {
            $remainder = ($number - 1) % 26;
            $name = chr(65 + $remainder).$name;
            $number = (int) (($number - $remainder - 1) / 26);
        }

        return $name;
    }
}
