<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            // Встроенная раздача Laravel заняла бы путь /storage/*; файлы отдаёт собственный
            // контроллер с проверкой прав (блок 2.5, R4 в docs/PHP_DESIGN.md).
            'serve' => false,
            'throw' => false,
            'report' => false,
        ],

        // Загрузки SkillUp (материалы, сдачи заданий, позже видео и записи): та же раскладка ключей, что у Node
        // (materials/…, submissions/…). Раздача — только через StorageController, прямого доступа из веба нет.
        // STORAGE_DRIVER=s3 переключает на S3-совместимое хранилище (MinIO, AWS S3) с теми же S3_* переменными, что у Node.
        // Бакет должен быть приватным: файлы отдаёт StorageController после проверки прав, редиректом на ссылку на 5 минут.
        'skillup' => env('STORAGE_DRIVER', 'local') === 's3' ? [
            'driver' => 's3',
            'key' => env('S3_ACCESS_KEY'),
            'secret' => env('S3_SECRET_KEY'),
            'region' => env('S3_REGION', 'us-east-1'),
            'bucket' => env('S3_BUCKET', 'skillup'),
            'endpoint' => env('S3_ENDPOINT'),
            'use_path_style_endpoint' => filter_var(env('S3_FORCE_PATH_STYLE', true), FILTER_VALIDATE_BOOLEAN),
            'visibility' => 'private',
            'throw' => false,
            'report' => false,
        ] : [
            'driver' => 'local',
            'root' => env('STORAGE_ROOT', storage_path('app/files')),
            'serve' => false,
            'throw' => false,
            'report' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => rtrim(env('APP_URL', 'http://localhost'), '/').'/storage',
            'visibility' => 'public',
            'throw' => false,
            'report' => false,
        ],

        's3' => [
            'driver' => 's3',
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),
            'region' => env('AWS_DEFAULT_REGION'),
            'bucket' => env('AWS_BUCKET'),
            'url' => env('AWS_URL'),
            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'throw' => false,
            'report' => false,
        ],

    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];
