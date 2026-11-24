<?php

namespace App\Services\Reports;

use Illuminate\Support\Carbon;

/**
 * Каталог отчётов (ПР №16): три отчёта разных типов и обязательные реквизиты 9–16,
 * которые попадают в каждый файл независимо от формата.
 */
final class ReportCatalog
{
    /** Форматы выгрузки: расширение => подпись. */
    public const FORMATS = [
        'pdf' => 'PDF',
        'docx' => 'Word (DOCX)',
        'xlsx' => 'Excel (XLSX)',
        'csv' => 'CSV',
        'json' => 'JSON',
        'xml' => 'XML',
    ];

    /** code => [title, type, purpose, columns] */
    public const REPORTS = [
        'enrollments' => [
            'title' => 'Отчёт о записях на курсы',
            'type' => 'информационный',
            'purpose' => 'Показывает, кто и когда записался на курс, и текущий прогресс обучения.',
            'columns' => [
                ['key' => 'index', 'title' => '№', 'width' => 6],
                ['key' => 'course', 'title' => 'Курс', 'width' => 32],
                ['key' => 'direction', 'title' => 'Направление', 'width' => 20],
                ['key' => 'student', 'title' => 'Студент', 'width' => 26],
                ['key' => 'email', 'title' => 'Email', 'width' => 26],
                ['key' => 'progress', 'title' => 'Прогресс, %', 'width' => 12],
                ['key' => 'status', 'title' => 'Статус', 'width' => 14],
                ['key' => 'enrolledAt', 'title' => 'Дата записи', 'width' => 14],
            ],
        ],
        'progress' => [
            'title' => 'Отчёт успеваемости по курсам',
            'type' => 'дифференциальный',
            'purpose' => 'Сравнивает показатели отчётного периода с предыдущим периодом такой же длины.',
            'columns' => [
                ['key' => 'index', 'title' => '№', 'width' => 6],
                ['key' => 'course', 'title' => 'Курс', 'width' => 34],
                ['key' => 'current', 'title' => 'Записей в периоде', 'width' => 16],
                ['key' => 'previous', 'title' => 'Записей ранее', 'width' => 16],
                ['key' => 'delta', 'title' => 'Прирост', 'width' => 12],
                ['key' => 'avgProgress', 'title' => 'Средний прогресс, %', 'width' => 18],
                ['key' => 'completion', 'title' => 'Завершаемость, %', 'width' => 18],
                ['key' => 'avgScore', 'title' => 'Средний балл тестов', 'width' => 18],
            ],
        ],
        'events' => [
            'title' => 'Отчёт журнала действий',
            'type' => 'событийный',
            'purpose' => 'Фиксирует события системы за период: кто, что и когда сделал (журнал аудита).',
            'columns' => [
                ['key' => 'index', 'title' => '№', 'width' => 6],
                ['key' => 'happenedAt', 'title' => 'Дата и время', 'width' => 22],
                ['key' => 'actor', 'title' => 'Пользователь', 'width' => 28],
                ['key' => 'action', 'title' => 'Действие', 'width' => 60],
                ['key' => 'reason', 'title' => 'Код причины', 'width' => 18],
            ],
        ],
    ];

    public static function exists(string $code): bool
    {
        return isset(self::REPORTS[$code]);
    }

    /** Описание отчёта вместе с форматами выгрузки. */
    public static function definition(string $code): array
    {
        $definition = self::REPORTS[$code];

        return [
            'code' => $code,
            'title' => $definition['title'],
            'type' => $definition['type'],
            'purpose' => $definition['purpose'],
            'columns' => $definition['columns'],
            'formats' => self::FORMATS,
        ];
    }

    /**
     * Обязательные реквизиты 9–16.
     *
     * @return list<array{n:int,label:string,value:string}>
     */
    public static function requisites(string $code, Carbon $from, Carbon $to, ?string $reasonCode = null, ?Carbon $formedAt = null): array
    {
        $timezone = (string) config('skillup.display_timezone');
        $definition = self::REPORTS[$code];
        $reasonCode = $reasonCode !== null && isset(config('reports.reasons')[$reasonCode])
            ? $reasonCode
            : (string) config('reports.default_reason');
        $reasonTitle = (string) (config('reports.reasons')[$reasonCode] ?? '');
        $formed = ($formedAt ?? Carbon::now($timezone))->copy()->setTimezone($timezone);

        $object = (string) config('reports.system')
            .'; идентификатор объекта: '.config('reports.system_id')
            .'; URL: '.config('reports.url');

        return [
            ['n' => 9, 'label' => 'Наименование отчёта', 'value' => $definition['title'].' ('.$definition['type'].' отчёт)'],
            ['n' => 10, 'label' => 'Отчётный период', 'value' => self::periodLabel($from, $to, $timezone)],
            ['n' => 11, 'label' => 'Объект отчёта', 'value' => $object],
            ['n' => 12, 'label' => 'Организация, формирующая отчёт', 'value' => config('reports.organization').', '.config('reports.unit')],
            ['n' => 13, 'label' => 'Дата формирования', 'value' => $formed->format('d.m.Y H:i')],
            ['n' => 14, 'label' => 'Ответственное лицо', 'value' => config('reports.signer.position').' '.config('reports.signer.name').', подпись ____________'],
            ['n' => 15, 'label' => 'Код причины представления', 'value' => $reasonCode.' — '.$reasonTitle],
            ['n' => 16, 'label' => 'Нормативный документ', 'value' => (string) config('reports.normative')],
        ];
    }

    public static function periodLabel(Carbon $from, Carbon $to, ?string $timezone = null): string
    {
        $tz = $timezone ?? (string) config('skillup.display_timezone');

        return $from->copy()->setTimezone($tz)->format('d.m.Y').' — '.$to->copy()->setTimezone($tz)->format('d.m.Y');
    }

    /** Часть имени файла с периодом: 20261101-20261117 (даты как в реквизитах). */
    public static function periodSlug(Carbon $from, Carbon $to): string
    {
        $tz = (string) config('skillup.display_timezone');

        return $from->copy()->setTimezone($tz)->format('Ymd').'-'.$to->copy()->setTimezone($tz)->format('Ymd');
    }
}
