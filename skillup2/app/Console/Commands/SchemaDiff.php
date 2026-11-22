<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use JsonException;

/**
 * Сверка схемы MySQL со схемой PostgreSQL Node-бэкенда (выгрузка в docs/inventory/pg-schema).
 *
 * В обе стороны проверяются: таблицы и движок, колонки, точный тип (включая unsigned), NULL, значения
 * по умолчанию, collation текстовых колонок, первичные ключи, уникальные и обычные индексы, внешние
 * ключи с правилами ON DELETE/ON UPDATE, CHECK-ограничения для бывших enum-типов Postgres.
 * Осознанные отличия (docs/PHP_DESIGN.md) перечислены в ALLOWED вместе с ожидаемым значением:
 * отличие засчитывается как осознанное, только если фактическое значение ровно такое.
 *
 *   php artisan skillup:schema-diff            — текущая база
 *   php artisan skillup:schema-diff --json     — машиночитаемый результат
 */
class SchemaDiff extends Command
{
    protected $signature = 'skillup:schema-diff {--pg= : Каталог с выгрузкой схемы Postgres} {--json : Вывести результат в JSON}';

    protected $description = 'Сравнить схему MySQL со схемой PostgreSQL Node-бэкенда';

    /** Служебные таблицы Laravel, которых не было в Node. */
    private const LARAVEL_TABLES = ['migrations', 'cache', 'cache_locks', 'jobs', 'job_batches', 'failed_jobs'];

    /** Collation по умолчанию: регистронезависимая (решение D3 для email). */
    private const DEFAULT_COLLATION = 'utf8mb4_unicode_ci';

    /** Колонки, которые в Postgres были чувствительны к регистру и должны такими остаться. */
    private const BINARY_COLLATION = ['webinars.room_name', 'certificates.certificate_code', 'lab_tasks.code'];

    /** Осознанные отличия: ключ различия → [ожидаемое фактическое значение, причина]. */
    public const ALLOWED = [
        'type:users.totp_secret' => ['text', 'секрет 2FA хранится зашифрованным'],
        'type:video_keys.key_hex' => ['text', 'ключ HLS хранится зашифрованным'],
        'extra-column:questions.order_num' => ['int NOT NULL', 'порядок вопросов в тесте'],
        'extra-table:webinar_chat_flags' => [null, 'баны и мьюты чата вебинара хранятся в базе и переживают перезапуск (в Node жили в памяти)'],
        'extra-column:certificates.student_name' => ['varchar(255) NULL', 'ФИО на момент выдачи сертификата'],
        'extra-column:users.bio' => ['text NULL', 'описание опыта преподавателя для публичной страницы (в Node не было)'],
        'extra-table:reviews' => [null, 'отзывы студентов о курсах (публичная часть из брифа; в Node не было)'],
        'extra-table:course_applications' => [null, 'заявки на курс с главной страницы (в Node не было)'],
        'extra-table:support_tickets' => [null, 'обращения в онлайн-поддержку (в Node не было)'],
        'extra-table:support_messages' => [null, 'сообщения обращений в поддержку (в Node не было)'],
        'extra-column:certificates.course_title' => ['varchar(255) NULL', 'название курса на момент выдачи сертификата'],
    ];

    public function handle(): int
    {
        $dir = $this->option('pg') ?: base_path('../docs/inventory/pg-schema');

        try {
            $differences = $this->compare($dir);
        } catch (JsonException $e) {
            $this->error("Не удалось прочитать выгрузку Postgres в {$dir}: {$e->getMessage()}");

            return self::FAILURE;
        }

        $unexpected = array_values(array_filter($differences, fn ($d) => ! $this->isAllowed($d)));

        if ($this->option('json')) {
            $this->line(json_encode(['differences' => array_values($differences), 'unexpected' => count($unexpected)], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        } else {
            foreach ($differences as $d) {
                $this->isAllowed($d)
                    ? $this->line("  [осознанно] {$d['message']} — ".self::ALLOWED[$d['key']][1])
                    : $this->error("  {$d['message']}");
            }
            $this->info($unexpected === [] ? 'Схема совпадает с Postgres (кроме осознанных отличий).' : 'Найдены расхождения: '.count($unexpected));
        }

        return $unexpected === [] ? self::SUCCESS : self::FAILURE;
    }

    /** @param array{key: string, message: string, actual: ?string} $d */
    private function isAllowed(array $d): bool
    {
        return isset(self::ALLOWED[$d['key']]) && self::ALLOWED[$d['key']][0] === $d['actual'];
    }

    /** @return list<array{key: string, message: string, actual: ?string}> */
    public function compare(string $dir): array
    {
        $pgColumns = collect($this->readJson("{$dir}/columns.json"))->groupBy('table_name');
        $pgConstraints = collect($this->readJson("{$dir}/constraints.json"));
        $pgIndexes = collect($this->readJson("{$dir}/indexes.json"));
        $pgEnums = $this->readJson("{$dir}/enums.json");

        $db = DB::connection()->getDatabaseName();
        $myColumns = collect(DB::select('SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, CHARACTER_MAXIMUM_LENGTH, DATETIME_PRECISION, COLLATION_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ?', [$db]))
            ->groupBy('TABLE_NAME');
        $myTables = collect(DB::select('SELECT TABLE_NAME, ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = ?', [$db, 'BASE TABLE']))->keyBy('TABLE_NAME');
        $myIndexes = collect(DB::select('SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, COLUMN_NAME, SEQ_IN_INDEX FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX', [$db]))
            ->groupBy(fn ($r) => $r->TABLE_NAME.'|'.$r->INDEX_NAME)
            ->map(fn (Collection $rows) => ['table' => $rows[0]->TABLE_NAME, 'name' => $rows[0]->INDEX_NAME, 'unique' => (int) $rows[0]->NON_UNIQUE === 0, 'columns' => $rows->pluck('COLUMN_NAME')->implode(',')])
            ->values();
        $myFks = collect(DB::select('SELECT k.TABLE_NAME, k.COLUMN_NAME, k.REFERENCED_TABLE_NAME, k.REFERENCED_COLUMN_NAME, r.DELETE_RULE, r.UPDATE_RULE FROM information_schema.KEY_COLUMN_USAGE k JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME WHERE k.TABLE_SCHEMA = ? AND k.REFERENCED_TABLE_NAME IS NOT NULL', [$db]));
        // В MySQL 5.7 нет information_schema.CHECK_CONSTRAINTS (и CHECK не исполняется): значения enum защищает проверка запросов в коде.
        $hasChecks = (int) DB::selectOne("SELECT COUNT(*) AS c FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'information_schema' AND TABLE_NAME = 'CHECK_CONSTRAINTS'")->c > 0;
        $myChecks = ! $hasChecks ? collect() : collect(DB::select('SELECT t.TABLE_NAME, c.CONSTRAINT_NAME, c.CHECK_CLAUSE FROM information_schema.TABLE_CONSTRAINTS t JOIN information_schema.CHECK_CONSTRAINTS c ON c.CONSTRAINT_SCHEMA = t.CONSTRAINT_SCHEMA AND c.CONSTRAINT_NAME = t.CONSTRAINT_NAME WHERE t.TABLE_SCHEMA = ? AND t.CONSTRAINT_TYPE = ?', [$db, 'CHECK']));

        $diff = [];
        $add = function (string $key, string $message, ?string $actual = null) use (&$diff) {
            $diff[] = ['key' => $key, 'message' => $message, 'actual' => $actual];
        };

        // ------------------------------------------------------------ таблицы и движок
        foreach ($pgColumns->keys() as $table) {
            if (! $myColumns->has($table)) {
                $add("missing-table:{$table}", "нет таблицы {$table}");
            } elseif (($myTables[$table]->ENGINE ?? null) !== 'InnoDB') {
                $add("engine:{$table}", "таблица {$table}: движок ".($myTables[$table]->ENGINE ?? '?').', нужен InnoDB (внешние ключи и транзакции)');
            }
        }
        foreach ($myColumns->keys() as $table) {
            if (! $pgColumns->has($table) && ! in_array($table, self::LARAVEL_TABLES, true)) {
                $add("extra-table:{$table}", "лишняя таблица {$table}");
            }
        }

        // ------------------------------------------------------------ колонки
        foreach ($pgColumns as $table => $cols) {
            if (! $myColumns->has($table)) {
                continue;
            }
            $mine = $myColumns[$table]->keyBy('COLUMN_NAME');
            $pgNames = $cols->pluck('column_name')->all();

            foreach ($cols as $pg) {
                $name = $pg['column_name'];
                $my = $mine[$name] ?? null;
                if ($my === null) {
                    $add("missing-column:{$table}.{$name}", "нет колонки {$table}.{$name}");

                    continue;
                }
                $expected = $this->expectedType($pg);
                $actual = $this->actualType($my);
                if ($expected !== $actual) {
                    $add("type:{$table}.{$name}", "тип {$table}.{$name}: ожидается {$expected} (в Postgres {$pg['udt_name']}), в MySQL {$actual}", $actual);
                }
                if (($pg['is_nullable'] === 'YES') !== ($my->IS_NULLABLE === 'YES')) {
                    $add("nullable:{$table}.{$name}", "NULL {$table}.{$name}: в Postgres {$pg['is_nullable']}, в MySQL {$my->IS_NULLABLE}");
                }
                $pgDefault = $this->normalizePgDefault($pg['column_default']);
                $myDefault = $this->normalizeMyDefault($my->COLUMN_DEFAULT);
                if ($pgDefault !== $myDefault) {
                    $add("default:{$table}.{$name}", "по умолчанию {$table}.{$name}: в Postgres ".var_export($pgDefault, true).', в MySQL '.var_export($myDefault, true));
                }
                if ($my->COLLATION_NAME !== null) {
                    $expectedCollation = in_array("{$table}.{$name}", self::BINARY_COLLATION, true) ? 'utf8mb4_bin' : self::DEFAULT_COLLATION;
                    if ($my->COLLATION_NAME !== $expectedCollation) {
                        $add("collation:{$table}.{$name}", "collation {$table}.{$name}: ожидается {$expectedCollation}, в MySQL {$my->COLLATION_NAME}");
                    }
                }
            }
            foreach ($mine as $name => $my) {
                if (! in_array($name, $pgNames, true)) {
                    $actual = $this->actualType($my).($my->IS_NULLABLE === 'YES' ? ' NULL' : ' NOT NULL').($my->COLUMN_DEFAULT !== null ? ' DEFAULT '.$my->COLUMN_DEFAULT : '');
                    $add("extra-column:{$table}.{$name}", "лишняя колонка {$table}.{$name} ({$actual})", $actual);
                }
            }
        }

        // ------------------------------------------------------------ первичные ключи
        foreach ($pgColumns->keys() as $table) {
            if (! $myColumns->has($table)) {
                continue;
            }
            $pk = $myIndexes->first(fn ($i) => $i['table'] === $table && $i['name'] === 'PRIMARY');
            if (($pk['columns'] ?? null) !== 'id') {
                $add("pk:{$table}", "первичный ключ {$table}: ожидается (id), в MySQL ".($pk ? "({$pk['columns']})" : 'нет'));
            }
        }

        // ------------------------------------------------------------ индексы (сравнение по набору колонок)
        $pgIndexSets = $pgIndexes->reject(fn ($i) => substr_compare($i['indexname'], '_pkey', -strlen('_pkey')) === 0)->map(function ($i) {
            preg_match('/\((.+)\)$/', $i['indexdef'], $m);

            return ['table' => $i['table_name'], 'unique' => strpos($i['indexdef'], 'UNIQUE') !== false, 'columns' => implode(',', array_map(fn ($s) => trim($s, ' "'), explode(',', $m[1])))];
        });
        foreach ($pgIndexSets as $i) {
            if (! $myIndexes->contains(fn ($x) => $x['table'] === $i['table'] && $x['columns'] === $i['columns'] && $x['unique'] === $i['unique'])) {
                $add("index:{$i['table']}.{$i['columns']}", 'нет '.($i['unique'] ? 'уникального индекса' : 'индекса')." {$i['table']}({$i['columns']})");
            }
        }
        $fkColumns = $myFks->map(fn ($f) => "{$f->TABLE_NAME}|{$f->COLUMN_NAME}")->all();
        foreach ($myIndexes as $x) {
            if ($x['name'] === 'PRIMARY' || ! $pgColumns->has($x['table'])) {
                continue;
            }
            $inPg = $pgIndexSets->contains(fn ($i) => $i['table'] === $x['table'] && $i['columns'] === $x['columns'] && $i['unique'] === $x['unique']);
            // Обычный индекс по одной колонке внешнего ключа MySQL создаёт сам: это не расхождение.
            $fkIndex = ! $x['unique'] && in_array("{$x['table']}|{$x['columns']}", $fkColumns, true);
            if (! $inPg && ! $fkIndex) {
                $add("extra-index:{$x['table']}.{$x['columns']}", 'лишний '.($x['unique'] ? 'уникальный индекс' : 'индекс')." {$x['table']}({$x['columns']})");
            }
        }

        // ------------------------------------------------------------ внешние ключи
        $pgFks = $pgConstraints->where('contype', 'f')->map(function ($c) {
            preg_match('/FOREIGN KEY \((\w+)\) REFERENCES (\w+)\((\w+)\)(.*)$/', $c['def'], $m);

            return [
                'table' => $c['table_name'], 'column' => $m[1], 'refTable' => $m[2], 'refColumn' => $m[3],
                'delete' => strpos($m[4], 'ON DELETE SET NULL') !== false ? 'SET NULL' : (strpos($m[4], 'ON DELETE CASCADE') !== false ? 'CASCADE' : 'RESTRICT'),
                'update' => strpos($m[4], 'ON UPDATE CASCADE') !== false ? 'CASCADE' : 'RESTRICT',
            ];
        });
        foreach ($pgFks as $f) {
            $fk = $myFks->first(fn ($x) => $x->TABLE_NAME === $f['table'] && $x->COLUMN_NAME === $f['column']);
            if ($fk === null) {
                $add("fk:{$f['table']}.{$f['column']}", "нет внешнего ключа {$f['table']}.{$f['column']} → {$f['refTable']}.{$f['refColumn']}");
            } elseif ([$fk->REFERENCED_TABLE_NAME, $fk->REFERENCED_COLUMN_NAME, $fk->DELETE_RULE, $fk->UPDATE_RULE] !== [$f['refTable'], $f['refColumn'], $f['delete'], $f['update']]) {
                $add("fk:{$f['table']}.{$f['column']}", "внешний ключ {$f['table']}.{$f['column']}: ожидается {$f['refTable']}.{$f['refColumn']} ON DELETE {$f['delete']} ON UPDATE {$f['update']}, в MySQL {$fk->REFERENCED_TABLE_NAME}.{$fk->REFERENCED_COLUMN_NAME} ON DELETE {$fk->DELETE_RULE} ON UPDATE {$fk->UPDATE_RULE}");
            }
        }
        foreach ($myFks as $fk) {
            if ($pgColumns->has($fk->TABLE_NAME) && ! $pgFks->contains(fn ($f) => $f['table'] === $fk->TABLE_NAME && $f['column'] === $fk->COLUMN_NAME)) {
                $add("extra-fk:{$fk->TABLE_NAME}.{$fk->COLUMN_NAME}", "лишний внешний ключ {$fk->TABLE_NAME}.{$fk->COLUMN_NAME} → {$fk->REFERENCED_TABLE_NAME}");
            }
        }

        // ------------------------------------------------------------ бывшие enum-типы → CHECK
        foreach ($pgColumns as $table => $cols) {
            foreach ($cols as $pg) {
                $labels = $pgEnums[$pg['udt_name']] ?? null;
                if (! $hasChecks || $labels === null || ! $myColumns->has($table)) {
                    continue;
                }
                $column = $pg['column_name'];
                $check = $myChecks->first(fn ($c) => $c->TABLE_NAME === $table && strpos($c->CHECK_CLAUSE, "`{$column}`") !== false);
                $allowed = $check ? $this->checkValues($check->CHECK_CLAUSE) : null;
                $expected = $labels;
                sort($expected);
                if ($allowed !== $expected) {
                    $add("check:{$table}.{$column}", "CHECK {$table}.{$column}: ожидаются значения ".implode(', ', $labels).', в MySQL '.($allowed === null ? 'ограничения нет' : implode(', ', $allowed)));
                }
            }
        }

        return $diff;
    }

    /** Значения из CHECK (`col` in (_utf8mb4\'A\',_utf8mb4\'B\')), отсортированные. MySQL экранирует кавычки. */
    private function checkValues(string $clause): array
    {
        preg_match_all("/'([^']*)'/", str_replace("\\'", "'", $clause), $m);
        $values = $m[1];
        sort($values);

        return $values;
    }

    private function expectedType(array $pg): string
    {
        switch ($pg['udt_name']) {
            case 'uuid':
                return 'char(36)';
            case 'varchar':
                return "varchar({$pg['character_maximum_length']})";
            case 'text':
                return 'mediumtext';
            case 'int4':
                return 'int';
            case 'bool':
                return 'tinyint(1)';
            case 'timestamptz':
                return 'datetime(3)';
            case 'date':
                return 'date';
            case 'jsonb':
                return 'json';
            case 'UserRole':
            case 'QuestionType':
            case 'VideoStatus':
                return 'varchar(20)';
            default:
                return 'unknown:'.$pg['udt_name'];
        }
    }

    private function actualType(object $my): string
    {
        switch ($my->DATA_TYPE) {
            case 'char':
            case 'varchar':
                return "{$my->DATA_TYPE}({$my->CHARACTER_MAXIMUM_LENGTH})";
            case 'datetime':
                return "datetime({$my->DATETIME_PRECISION})";
            case 'tinyint':
            case 'int':
            case 'bigint':
            case 'smallint':
                // MySQL 5.7 добавляет ширину вывода целых типов (int(11)), в 8.0 её нет.
                return preg_replace('/^(tinyint(?!\(1\))|smallint|mediumint|int|bigint)\(\d+\)/', '$1', $my->COLUMN_TYPE);
            default:
                return $my->DATA_TYPE;
        }
    }

    private function normalizePgDefault(?string $default): ?string
    {
        if ($default === null) {
            return null;
        }
        if (in_array($default, ['CURRENT_TIMESTAMP', 'now()'], true)) {
            return 'now';
        }
        if ($default === 'false') {
            return '0';
        }
        if ($default === 'true') {
            return '1';
        }
        if (preg_match("/^'(.*)'::/u", $default, $m)) {
            return $m[1];
        }

        return $default;
    }

    private function normalizeMyDefault(?string $default): ?string
    {
        if ($default === null) {
            return null;
        }
        if (preg_match('/^CURRENT_TIMESTAMP(\(\d\))?$/i', $default)) {
            return 'now';
        }

        return trim($default, "'");
    }

    /** @throws JsonException */
    private function readJson(string $path): array
    {
        $raw = (string) @file_get_contents($path);

        return json_decode(preg_replace('/^\xEF\xBB\xBF/', '', $raw), true, 512, JSON_THROW_ON_ERROR);
    }
}
