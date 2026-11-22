<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * В Postgres роль, тип вопроса и статус видео были типами-перечислениями (UserRole, QuestionType,
 * VideoStatus): база не принимала другое значение. В MySQL это VARCHAR(20), поэтому ту же защиту
 * дают CHECK-ограничения (MySQL 8.4 их применяет). Значения — из backend/prisma/schema.prisma.
 */
return new class extends Migration
{
    private const CHECKS = [
        ['users', 'users_role_check', 'role', ['STUDENT', 'TEACHER', 'ADMIN']],
        ['questions', 'questions_type_check', 'type', ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MATCHING', 'OPEN_ANSWER']],
        ['lessons', 'lessons_video_status_check', 'video_status', ['NONE', 'UPLOADED', 'PROCESSING', 'READY', 'FAILED']],
    ];

    public function up(): void
    {
        foreach (self::CHECKS as [$table, $name, $column, $values]) {
            $list = implode(', ', array_map(fn ($v) => "'{$v}'", $values));
            DB::statement("ALTER TABLE `{$table}` ADD CONSTRAINT `{$name}` CHECK (`{$column}` IN ({$list}))");
        }
    }

    public function down(): void
    {
        foreach (self::CHECKS as [$table, $name]) {
            DB::statement("ALTER TABLE `{$table}` DROP CHECK `{$name}`");
        }
    }
};
