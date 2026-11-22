<?php

namespace App\Console\Commands;

use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Console\Command;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use stdClass;
use Throwable;

/**
 * Перенос данных из выгрузки PostgreSQL (backend/scripts/export-data.ts) в MySQL.
 * docs/PHP_DESIGN.md, раздел 3.
 *
 *   php artisan skillup:import <каталог>            — в пустую базу
 *   php artisan skillup:import <каталог> --fresh    — очистить 28 таблиц и загрузить заново
 *
 * Гарантии:
 *  - файлы выгрузки сверяются с manifest.json по числу строк и SHA-256 (смесь двух выгрузок не пройдёт);
 *  - всё в одной транзакции: при любой ошибке база остаётся как была;
 *  - внешние ключи не отключаются: строки грузятся в порядке «родитель → потомок»;
 *  - после загрузки КАЖДАЯ строка читается обратно и сравнивается с источником по всем колонкам
 *    (JSON — с учётом разницы {} и []), включая вычисленный questions.order_num;
 *  - в сообщениях об ошибках нет значений паролей, секретов и SQL с данными.
 *
 * Преобразования при переносе (осознанные, см. проект):
 *  - email приводится к нижнему регистру (решение D3); адреса, которые MySQL считает одинаковыми
 *    (регистр, «é» и «e»…), — ошибка до загрузки, а не тихое слияние;
 *  - users.totp_secret и video_keys.key_hex шифруются ключом приложения (R8);
 *  - questions.order_num проставляется по порядку вопросов в выгрузке (в Postgres колонки не было);
 *  - время переводится в DATETIME(3) UTC, даты — в DATE, JSON переносится без потерь.
 */
class ImportData extends Command
{
    protected $signature = 'skillup:import
        {dir : Каталог с выгрузкой}
        {--fresh : Очистить таблицы перед загрузкой}
        {--force : Не спрашивать подтверждение}
        {--report= : Куда записать отчёт (по умолчанию storage/app/import-reports)}';

    protected $description = 'Перенести данные из выгрузки PostgreSQL в MySQL с построчной сверкой';

    /** Порядок загрузки: родительские таблицы раньше дочерних. */
    public const TABLES = [
        'users', 'courses', 'modules', 'lessons', 'quizzes', 'questions', 'quiz_submissions',
        'webinars', 'webinar_attendance', 'webinar_messages', 'webinar_poll_votes',
        'forum_threads', 'forum_posts', 'certificates', 'enrollments', 'lesson_progress',
        'video_keys', 'assignments', 'assignment_submissions', 'materials', 'notifications',
        'events', 'event_rsvps', 'lab_tasks', 'lab_completions', 'lesson_notes',
        'activity_days', 'audit_logs',
    ];

    /** Колонки, которые хранятся зашифрованными. */
    private const ENCRYPTED = ['users' => ['totp_secret'], 'video_keys' => ['key_hex']];

    /** Значения этих колонок никогда не печатаются. */
    private const SECRET = ['password_hash', 'totp_secret', 'key_hex', 'email'];

    /** Колонки, которых не было в Postgres и которые вычисляются при переносе. */
    private const DERIVED = ['questions' => ['order_num']];

    /** Колонки, которых нет в выгрузке из Node и которые остаются пустыми (NULL): снимок ФИО и названия курса в сертификате. */
    private const OPTIONAL = ['certificates' => ['student_name', 'course_title'], 'users' => ['bio']];

    private const CHUNK = 200;

    /** @var array<string, array<string, string>> таблица → колонка → тип MySQL */
    private array $types = [];

    private string $currentTable = '';

    public function handle(): int
    {
        $dir = rtrim((string) $this->argument('dir'), '/\\');
        $database = DB::connection()->getDatabaseName();

        try {
            $manifest = $this->readManifest($dir);
            $source = $this->loadSource($dir, $manifest);
            $this->types = $this->loadTargetTypes();
            $this->checkColumns($source);
            $this->checkEmails($source['users']);
        } catch (Throwable $e) {
            $this->error('Выгрузка не прошла проверку: '.$this->safeMessage($e));

            return self::FAILURE;
        }

        $existing = array_filter(array_map(fn ($t) => DB::table($t)->count(), array_combine(self::TABLES, self::TABLES)));
        if ($existing !== [] && ! $this->option('fresh')) {
            $this->error("В базе «{$database}» уже есть данные (".implode(', ', array_map(fn ($t, $n) => "{$t}: {$n}", array_keys($existing), $existing)).'). Запустите с --fresh, чтобы очистить таблицы.');

            return self::FAILURE;
        }
        if ($this->option('fresh') && $existing !== [] && ! $this->option('force')
            && ! $this->confirm("Удалить все данные 28 таблиц в базе «{$database}» и загрузить выгрузку заново?")) {
            $this->warn('Отменено.');

            return self::FAILURE;
        }

        $this->info("Загрузка в «{$database}» из {$dir} (выгрузка от ".($manifest['exportedAt'] ?? '?').')');

        try {
            $report = DB::transaction(function () use ($source) {
                if ($this->option('fresh')) {
                    foreach (array_reverse(self::TABLES) as $table) {
                        $this->currentTable = $table;
                        DB::table($table)->delete();
                    }
                }
                foreach (self::TABLES as $table) {
                    $this->currentTable = $table;
                    foreach (array_chunk($this->transformTable($table, $source[$table]), self::CHUNK) as $chunk) {
                        DB::table($table)->insert($chunk);
                    }
                }

                return $this->verify($source);
            });
        } catch (Throwable $e) {
            $this->error("Перенос отменён, база не изменилась. Таблица {$this->currentTable}: ".$this->safeMessage($e));

            return self::FAILURE;
        }

        // Результат показываем сразу после фиксации: запись отчёта уже не влияет на данные.
        $this->table(['Таблица', 'Postgres', 'MySQL', 'Сверено строк'], array_map(
            fn ($t) => [$t, $report[$t]['source'], $report[$t]['target'], $report[$t]['verified']],
            self::TABLES,
        ));
        $total = array_sum(array_column($report, 'target'));
        $this->info("Готово: {$total} строк в ".count(self::TABLES).' таблицах, каждая строка сверена с источником.');
        $this->writeReport($database, $manifest, $report, $total);

        return self::SUCCESS;
    }

    // ------------------------------------------------------------------ проверки до загрузки

    private function readManifest(string $dir): array
    {
        $manifest = json_decode($this->readFile("{$dir}/manifest.json"), true, 512, JSON_THROW_ON_ERROR);
        foreach (self::TABLES as $table) {
            if (! isset($manifest['tables'][$table], $manifest['sha256'][$table])) {
                throw new RuntimeException("в manifest.json нет числа строк или SHA-256 для таблицы {$table}");
            }
        }

        return $manifest;
    }

    /** @return array<string, list<array<string, mixed>>> */
    private function loadSource(string $dir, array $manifest): array
    {
        $source = [];
        foreach (self::TABLES as $table) {
            $raw = $this->readFile("{$dir}/{$table}.json");
            if (hash('sha256', $raw) !== $manifest['sha256'][$table]) {
                throw new RuntimeException("{$table}.json не совпадает с manifest.json по SHA-256 (файл изменён или от другой выгрузки)");
            }
            // Объекты JSON декодируются как stdClass: так {} не превращается в [] (разница важна для JSON-колонок).
            $rows = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
            if (! is_array($rows) || count($rows) !== (int) $manifest['tables'][$table]) {
                throw new RuntimeException("{$table}.json: строк ".(is_array($rows) ? count($rows) : 0).", а в manifest.json {$manifest['tables'][$table]}");
            }
            $source[$table] = array_map(fn (stdClass $row) => get_object_vars($row), $rows);
        }

        return $source;
    }

    /** @return array<string, array<string, string>> */
    private function loadTargetTypes(): array
    {
        $types = [];
        $rows = DB::select('SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ?', [DB::connection()->getDatabaseName()]);
        foreach ($rows as $r) {
            $types[$r->TABLE_NAME][$r->COLUMN_NAME] = $r->DATA_TYPE;
        }
        foreach (self::TABLES as $table) {
            if (! isset($types[$table])) {
                throw new RuntimeException("в MySQL нет таблицы {$table}: сначала выполните php artisan migrate");
            }
        }

        return $types;
    }

    /** Набор колонок источника и приёмника должен совпадать: иначе данные молча потерялись бы или заменились значениями по умолчанию. */
    private function checkColumns(array $source): void
    {
        foreach (self::TABLES as $table) {
            if ($source[$table] === []) {
                continue;
            }
            $sourceCols = array_keys($source[$table][0]);
            $targetCols = array_keys($this->types[$table]);

            $missing = array_diff($sourceCols, $targetCols);
            $unfilled = array_diff($targetCols, $sourceCols, self::DERIVED[$table] ?? [], self::OPTIONAL[$table] ?? []);
            if ($missing !== []) {
                throw new RuntimeException("{$table}: в MySQL нет колонок ".implode(', ', $missing));
            }
            if ($unfilled !== []) {
                throw new RuntimeException("{$table}: в выгрузке нет колонок ".implode(', ', $unfilled));
            }
        }
    }

    /**
     * Решение D3: email уникален без учёта регистра. Дубликаты ищем по правилам сравнения самой MySQL
     * (collation колонки users.email), чтобы поймать и «josé»/«jose», которые mb_strtolower не сравнит.
     * Временная таблица не прерывает транзакций и исчезает с соединением.
     */
    private function checkEmails(array $users): void
    {
        $collation = DB::selectOne('SELECT COLLATION_NAME AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?', [DB::connection()->getDatabaseName(), 'users', 'email'])->c;

        DB::statement("CREATE TEMPORARY TABLE skillup_import_emails (id CHAR(36), email VARCHAR(255) COLLATE {$collation})");
        try {
            foreach (array_chunk($users, 500) as $chunk) {
                DB::table('skillup_import_emails')->insert(array_map(fn ($u) => ['id' => $u['id'], 'email' => mb_strtolower(trim((string) $u['email']))], $chunk));
            }
            $duplicates = DB::select("SELECT GROUP_CONCAT(email ORDER BY email SEPARATOR ' и ') AS emails FROM skillup_import_emails GROUP BY email HAVING COUNT(*) > 1");
        } finally {
            DB::statement('DROP TEMPORARY TABLE IF EXISTS skillup_import_emails');
        }

        if ($duplicates !== []) {
            $list = implode('; ', array_map(fn ($d) => $d->emails, $duplicates));
            throw new RuntimeException("email совпадают без учёта регистра и диакритики: {$list}. Объедините или переименуйте учётные записи до переноса");
        }
    }

    // ------------------------------------------------------------------ преобразования

    /** @return list<array<string, mixed>> */
    private function transformTable(string $table, array $rows): array
    {
        $out = [];
        foreach ($rows as $row) {
            $converted = [];
            foreach ($row as $column => $value) {
                $converted[$column] = $this->toMysql($table, $column, $value);
            }
            $out[] = $converted;
        }

        if ($table === 'questions') {
            foreach ($this->questionOrder($rows) as $i => $order) {
                $out[$i]['order_num'] = $order;
            }
        }

        return $out;
    }

    /** Номер вопроса внутри теста по порядку выгрузки (в нём их отдавал Node). @return list<int> */
    private function questionOrder(array $rows): array
    {
        $counters = [];

        return array_map(function ($row) use (&$counters) {
            return $counters[$row['quiz_id']] = ($counters[$row['quiz_id']] ?? 0) + 1;
        }, $rows);
    }

    /**
     * @param mixed $value
     * @return mixed
     */
    private function toMysql(string $table, string $column, $value)
    {
        if ($value === null) {
            return null;
        }
        if ($table === 'users' && $column === 'email') {
            return mb_strtolower(trim((string) $value));
        }
        if (in_array($column, self::ENCRYPTED[$table] ?? [], true)) {
            return Crypt::encryptString((string) $value);
        }

        switch ($this->types[$table][$column]) {
            case 'datetime':
                return self::utc((string) $value)->format('Y-m-d H:i:s.v');
            case 'date':
                return self::utc((string) $value)->format('Y-m-d');
            case 'json':
                return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
            case 'tinyint':
                return $value ? 1 : 0;
            default:
                return $value;
        }
    }

    /** ISO с «Z» из выгрузки и «Y-m-d H:i:s.v» из MySQL (без пояса — это UTC) → время в UTC. */
    private static function utc(string $value): DateTimeImmutable
    {
        $utc = new DateTimeZone('UTC');

        return (new DateTimeImmutable($value, $utc))->setTimezone($utc);
    }

    // ------------------------------------------------------------------ сверка после загрузки

    /** @return array<string, array{source: int, target: int, verified: int}> */
    private function verify(array $source): array
    {
        $report = [];
        foreach (self::TABLES as $table) {
            $this->currentTable = $table;
            $target = DB::table($table)->get()->keyBy('id');
            if ($target->count() !== count($source[$table])) {
                throw new RuntimeException('в Postgres '.count($source[$table]).' строк, в MySQL '.$target->count());
            }

            $order = $table === 'questions' ? $this->questionOrder($source[$table]) : [];
            $verified = 0;
            foreach ($source[$table] as $i => $row) {
                if ($target->get($row['id']) === null) {
                    throw new RuntimeException("нет строки {$row['id']}");
                }
                $loaded = $target->get($row['id']);
                foreach ($row as $column => $value) {
                    $expected = $this->comparable($table, $column, $value, true);
                    $actual = $this->comparable($table, $column, $loaded->{$column}, false);
                    if ($expected !== $actual) {
                        $shown = in_array($column, self::SECRET, true)
                            ? '(значения скрыты)'
                            : 'ожидалось '.var_export($expected, true).', загружено '.var_export($actual, true);
                        throw new RuntimeException("колонка {$column} строки {$row['id']} не совпала: {$shown}");
                    }
                }
                if ($order !== [] && (int) $loaded->order_num !== $order[$i]) {
                    throw new RuntimeException("order_num вопроса {$row['id']}: ожидалось {$order[$i]}, загружено {$loaded->order_num}");
                }
                $verified++;
            }
            $report[$table] = ['source' => count($source[$table]), 'target' => $target->count(), 'verified' => $verified];
        }

        return $report;
    }

    /** Приводит значение источника и значение из MySQL к одному виду для сравнения.
     * @param mixed $value
     * @return mixed */
    private function comparable(string $table, string $column, $value, bool $fromSource)
    {
        if ($value === null) {
            return null;
        }
        if ($table === 'users' && $column === 'email') {
            // Ожидаем нижний регистр, а загруженное сравниваем как есть: так проверяется само преобразование.
            return $fromSource ? mb_strtolower(trim((string) $value)) : (string) $value;
        }
        if (in_array($column, self::ENCRYPTED[$table] ?? [], true)) {
            return $fromSource ? (string) $value : Crypt::decryptString((string) $value);
        }

        switch ($this->types[$table][$column]) {
            case 'datetime':
                return self::utc((string) $value)->format('Y-m-d\TH:i:s.v\Z');
            case 'date':
                return self::utc((string) $value)->format('Y-m-d');
            case 'json':
                return self::canonicalJson($fromSource ? $value : json_decode((string) $value, false, 512, JSON_THROW_ON_ERROR));
            case 'tinyint':
                return (bool) $value;
            case 'int':
                return is_numeric($value) ? (int) $value : $value;
            default:
                return is_scalar($value) ? (string) $value : $value;
        }
    }

    /**
     * @param mixed $value
     */
    private static function canonicalJson($value): string
    {
        if ($value instanceof stdClass) {
            $props = get_object_vars($value);
            ksort($props, SORT_STRING);
            $parts = [];
            foreach ($props as $k => $v) {
                $parts[] = json_encode((string) $k, JSON_UNESCAPED_UNICODE).':'.self::canonicalJson($v);
            }

            return '{'.implode(',', $parts).'}';
        }
        if (is_array($value)) {
            return '['.implode(',', array_map(\Closure::fromCallable([self::class, 'canonicalJson']), $value)).']';
        }

        return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
    }

    // ------------------------------------------------------------------ отчёт и сообщения

    private function writeReport(string $database, array $manifest, array $report, int $total): void
    {
        $path = $this->option('report') ?: storage_path('app/import-reports/import-'.now()->format('Ymd-His').'.json');
        $body = [
            'database' => $database,
            'importedAt' => now()->toISOString(),
            'exportedAt' => $manifest['exportedAt'] ?? null,
            // Отпечаток ключа шифрования: секреты 2FA и ключи HLS расшифруются только этим APP_KEY.
            'appKeyFingerprint' => substr(hash('sha256', (string) config('app.key')), 0, 12),
            'tables' => $report,
            'totalRows' => $total,
        ];

        try {
            if (! is_dir(dirname($path))) {
                mkdir(dirname($path), 0700, true);
            }
            if (file_put_contents($path, json_encode($body, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)) === false) {
                throw new RuntimeException('файл не записан');
            }
            $this->info("Отчёт: {$path}");
        } catch (Throwable $e) {
            $this->warn("Данные загружены, но отчёт не записан ({$path}): ".$e->getMessage());
        }
        $this->warn("Секреты 2FA и ключи видео зашифрованы ключом APP_KEY (отпечаток {$body['appKeyFingerprint']}). Сохраните ключ в надёжном месте: без него их не расшифровать.");
    }

    /** Текст ошибки без SQL и значений строк (в нём были бы email, хэши паролей и шифртексты). */
    private function safeMessage(Throwable $e): string
    {
        if ($e instanceof QueryException) {
            return 'SQLSTATE['.($e->errorInfo[0] ?? '?').'] '.($e->errorInfo[2] ?? 'ошибка базы данных');
        }

        return $e->getMessage();
    }

    private function readFile(string $path): string
    {
        if (! is_file($path)) {
            throw new RuntimeException("нет файла {$path}");
        }

        return preg_replace('/^\xEF\xBB\xBF/', '', (string) file_get_contents($path));
    }
}
