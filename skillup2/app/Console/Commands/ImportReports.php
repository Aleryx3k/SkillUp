<?php

namespace App\Console\Commands;

use App\Services\Reports\SourceImport;
use Illuminate\Console\Command;

/**
 * Импорт исходных данных для отчётов (ПР №16) с проверкой структуры и обязательных полей.
 *
 *   php artisan reports:import storage/app/import/enrollments.csv
 *   php artisan reports:import storage/app/import/enrollments.csv --commit
 */
class ImportReports extends Command
{
    protected $signature = 'reports:import
        {file : CSV или JSON с исходными данными}
        {--dataset=enrollments : Набор данных (enrollments)}
        {--commit : Записать данные; без флага выполняется только проверка}';

    protected $description = 'Загрузить исходные данные для отчётов и проверить их структуру';

    public function handle(SourceImport $import): int
    {
        $path = (string) $this->argument('file');
        if (! is_file($path)) {
            $this->error('Файл не найден: '.$path);

            return 1;
        }

        $result = $import->run($path, basename($path), (string) $this->option('dataset'), (bool) $this->option('commit'));
        if (! $result['ok']) {
            $this->error((string) $result['message']);

            return 1;
        }

        $this->table(['Показатель', 'Значение'], [
            ['Строк в файле', (string) $result['rows']],
            ['Прошли проверку', (string) $result['accepted']],
            ['Ошибок', (string) $result['errorCount']],
            ['Режим', $result['committed'] ? 'запись' : 'проверка (dry-run)'],
            ['Добавлено', (string) $result['inserted']],
            ['Пропущено (уже есть)', (string) $result['skipped']],
        ]);

        foreach ($result['errors'] as $error) {
            $this->warn('  '.$error);
        }

        return 0;
    }
}
