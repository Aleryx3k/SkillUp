<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Уникальный индекс (user_id, course_id) на таблице certificates: защищает от дублей сертификатов
 * при параллельных запросах выдачи без удерживания блокировки строки на время генерации PDF.
 * Безопасно применяется как на существующих БД (с очисткой возможных старых дублей), так и после
 * свежей миграции create_certificates_table, где индекс уже создан.
 */
return new class extends Migration
{
    private const INDEX_NAME = 'certificates_user_id_course_id_key';

    public function up(): void
    {
        if (! Schema::hasTable('certificates') || $this->hasUniqueIndex()) {
            return;
        }

        // На случай существующей базы с дублями оставляем самый ранний сертификат на пару (user_id, course_id).
        $duplicates = DB::table('certificates')
            ->select('user_id', 'course_id', DB::raw('COUNT(*) as cnt'))
            ->groupBy('user_id', 'course_id')
            ->having('cnt', '>', 1)
            ->get();

        foreach ($duplicates as $dup) {
            $ids = DB::table('certificates')
                ->where('user_id', $dup->user_id)
                ->where('course_id', $dup->course_id)
                ->orderBy('issued_at')
                ->orderBy('id')
                ->pluck('id')
                ->all();

            if (count($ids) > 1) {
                DB::table('certificates')->whereIn('id', array_slice($ids, 1))->delete();
            }
        }

        Schema::table('certificates', function (Blueprint $table) {
            $table->unique(['user_id', 'course_id'], self::INDEX_NAME);
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('certificates') || ! $this->hasUniqueIndex()) {
            return;
        }

        Schema::table('certificates', function (Blueprint $table) {
            $table->dropUnique(self::INDEX_NAME);
        });
    }

    private function hasUniqueIndex(): bool
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'mysql') {
            $db = Schema::getConnection()->getDatabaseName();
            $rows = DB::select(
                'SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?',
                [$db, 'certificates', self::INDEX_NAME]
            );

            return count($rows) > 0;
        }

        if ($driver === 'sqlite') {
            $indexes = DB::select("PRAGMA index_list('certificates')");
            foreach ($indexes as $index) {
                if (($index->name ?? '') === self::INDEX_NAME) {
                    return true;
                }
            }

            return false;
        }

        try {
            $sm = Schema::getConnection()->getDoctrineSchemaManager();
            $indexes = $sm->listTableIndexes('certificates');

            return isset($indexes[self::INDEX_NAME]);
        } catch (\Throwable $e) {
            return false;
        }
    }
};
