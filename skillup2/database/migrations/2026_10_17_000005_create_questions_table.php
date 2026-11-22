<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица questions как model Question в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('questions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('quiz_id');
            $table->string('type', 20);
            $table->mediumText('prompt');
            $table->integer('points')->default(1);
            $table->json('payload');
            // Порядок вопроса в тесте: в Postgres его не было, порядок зависел от физического
            // порядка строк (docs/PHP_DESIGN.md, раздел 3). Заполняется при переносе данных.
            $table->integer('order_num');
            $table->foreign('quiz_id')->references('id')->on('quizzes')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('questions');
    }
};
