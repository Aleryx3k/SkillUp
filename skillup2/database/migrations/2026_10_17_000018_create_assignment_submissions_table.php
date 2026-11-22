<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица assignment_submissions как model AssignmentSubmission в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assignment_submissions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('assignment_id');
            $table->uuid('student_id');
            $table->mediumText('content');
            $table->string('file_url', 512)->nullable();
            $table->string('status', 20)->default('SUBMITTED');
            $table->integer('score')->nullable();
            $table->mediumText('feedback')->nullable();
            $table->dateTime('submitted_at', 3)->useCurrent();
            $table->dateTime('graded_at', 3)->nullable();
            $table->unique(['assignment_id', 'student_id'], 'assignment_submissions_assignment_id_student_id_key');
            $table->foreign('assignment_id')->references('id')->on('assignments')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('student_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assignment_submissions');
    }
};
