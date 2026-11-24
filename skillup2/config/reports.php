<?php

/**
 * Реквизиты отчётов (практическая работа №16, пп. 9–16): кто формирует, по какому документу и кто подписывает.
 * Значения переопределяются в .env, чтобы отчётность можно было перевести на другую организацию.
 */
return [
    'organization' => env('REPORT_ORG', 'ООО «Скиллап»'),
    'unit' => env('REPORT_UNIT', 'Учебный отдел'),
    'system' => env('REPORT_SYSTEM', 'Информационная система онлайн-обучения SkillUp'),
    'system_id' => env('REPORT_SYSTEM_ID', 'SKILLUP-WEB-01'),
    'url' => env('REPORT_URL', 'http://skillup2/'),
    'signer' => [
        'position' => env('REPORT_SIGNER_POSITION', 'Начальник учебного отдела'),
        'name' => env('REPORT_SIGNER_NAME', 'Анна Администратор'),
    ],
    'normative' => env('REPORT_NORMATIVE', 'ГОСТ Р 7.0.97-2016 (оформление документов); регламент отчётности SkillUp, ред. 2026'),
    /** Коды причин представления для событийных отчётов (п. 15 реквизитов). */
    'reasons' => [
        'CODE_PERIOD' => 'Плановая отчётность за период',
        'CODE_CHANGE' => 'Изменение функциональности системы',
        'CODE_INCIDENT' => 'Инцидент информационной безопасности',
        'CODE_DECOMMISSION' => 'Прекращение использования объекта',
    ],
    'default_reason' => env('REPORT_REASON', 'CODE_PERIOD'),
    /** Сколько строк отчёт берёт за один раз (защита от выгрузки всей базы в память). */
    'max_rows' => (int) env('REPORT_MAX_ROWS', 5000),
];
