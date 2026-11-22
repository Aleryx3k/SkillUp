<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Индексы производительности для частых запросов:
 * - webinar_attendance: поиск активных/прошедших сессий по вебинару, пользователю и времени;
 * - quiz_submissions: подсчёт попыток студента по тесту и история сдач;
 * - lesson_progress: подсчёт завершённых уроков пользователя;
 * - enrollments: выборка завершённых/активных записей по курсу;
 * - certificates: список выданных сертификатов пользователя в порядке выдачи.
 */
return new class extends Migration
{
    /**
     * @var array<string, array<string, string[]>>
     */
    private array $indexes = [
        'webinar_attendance' => [
            'webinar_attendance_webinar_user_joined_idx' => ['webinar_id', 'user_id', 'joined_at'],
            'webinar_attendance_webinar_left_seen_idx' => ['webinar_id', 'left_at', 'last_seen_at'],
        ],
        'quiz_submissions' => [
            'quiz_submissions_quiz_student_idx' => ['quiz_id', 'student_id'],
            'quiz_submissions_student_submitted_idx' => ['student_id', 'submitted_at'],
        ],
        'lesson_progress' => [
            'lesson_progress_user_completed_idx' => ['user_id', 'completed'],
        ],
        'enrollments' => [
            'enrollments_course_completed_idx' => ['course_id', 'completed'],
        ],
        'certificates' => [
            'certificates_user_issued_idx' => ['user_id', 'issued_at'],
        ],
    ];

    public function up(): void
    {
        foreach ($this->indexes as $tableName => $tableIndexes) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            foreach ($tableIndexes as $indexName => $columns) {
                if ($this->hasIndex($tableName, $indexName)) {
                    continue;
                }

                Schema::table($tableName, function (Blueprint $table) use ($columns, $indexName) {
                    $table->index($columns, $indexName);
                });
            }
        }
    }

    public function down(): void
    {
        foreach ($this->indexes as $tableName => $tableIndexes) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            foreach (array_keys($tableIndexes) as $indexName) {
                if (! $this->hasIndex($tableName, $indexName)) {
                    continue;
                }

                Schema::table($tableName, function (Blueprint $table) use ($indexName) {
                    $table->dropIndex($indexName);
                });
            }
        }
    }

    private function hasIndex(string $tableName, string $indexName): bool
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'mysql') {
            $db = Schema::getConnection()->getDatabaseName();
            $rows = DB::select(
                'SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?',
                [$db, $tableName, $indexName]
            );

            return count($rows) > 0;
        }

        if ($driver === 'sqlite') {
            $indexes = DB::select("PRAGMA index_list('{$tableName}')");
            foreach ($indexes as $index) {
                if (($index->name ?? '') === $indexName) {
                    return true;
                }
            }

            return false;
        }

        try {
            $sm = Schema::getConnection()->getDoctrineSchemaManager();
            $indexes = $sm->listTableIndexes($tableName);

            return isset($indexes[$indexName]);
        } catch (\Throwable $e) {
            return false;
        }
    }
};
