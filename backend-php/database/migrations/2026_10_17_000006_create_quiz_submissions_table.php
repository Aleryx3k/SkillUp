<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица quiz_submissions как model QuizSubmission в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quiz_submissions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('quiz_id');
            $table->uuid('student_id');
            $table->integer('score');
            $table->boolean('passed');
            $table->json('answers_payload');
            $table->dateTime('submitted_at', 3)->useCurrent();
            $table->foreign('quiz_id')->references('id')->on('quizzes')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('student_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quiz_submissions');
    }
};
