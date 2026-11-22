<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица courses как model Course в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('title', 255);
            $table->mediumText('description')->nullable();
            $table->uuid('teacher_id');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->integer('track')->default(0);
            $table->foreign('teacher_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
