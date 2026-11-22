<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица webinar_attendance как model WebinarAttendance в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webinar_attendance', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('webinar_id');
            $table->uuid('user_id');
            $table->dateTime('joined_at', 3)->useCurrent();
            $table->dateTime('last_seen_at', 3)->useCurrent();
            $table->dateTime('left_at', 3)->nullable();
            $table->integer('duration_sec')->default(0);
            $table->index(['webinar_id'], 'webinar_attendance_webinar_id_idx');
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('webinar_id')->references('id')->on('webinars')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webinar_attendance');
    }
};
