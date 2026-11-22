<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица lesson_progress как model LessonProgress в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lesson_progress', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('user_id');
            $table->uuid('lesson_id');
            $table->boolean('completed')->default(false);
            $table->dateTime('updated_at', 3)->useCurrent();
            $table->unique(['user_id', 'lesson_id'], 'lesson_progress_user_id_lesson_id_key');
            $table->foreign('lesson_id')->references('id')->on('lessons')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_progress');
    }
};
