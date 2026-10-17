<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица webinars как model Webinar в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webinars', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('course_id');
            $table->uuid('teacher_id');
            $table->string('title', 255);
            $table->string('room_name', 255)->collation('utf8mb4_bin');
            $table->dateTime('start_time', 3);
            $table->dateTime('end_time', 3);
            $table->boolean('is_live')->default(false);
            $table->string('recording_s3_key', 512)->nullable();
            $table->unique(['room_name'], 'webinars_room_name_key');
            $table->foreign('course_id')->references('id')->on('courses')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('teacher_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webinars');
    }
};
