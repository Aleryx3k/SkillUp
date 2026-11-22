<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица lessons как model Lesson в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('module_id');
            $table->string('title', 255);
            $table->mediumText('content')->nullable();
            $table->string('video_s3_key', 512)->nullable();
            $table->string('hls_playlist_url', 512)->nullable();
            $table->string('subtitles_vtt_url', 512)->nullable();
            $table->integer('order_num')->default(1);
            $table->mediumText('video_error')->nullable();
            $table->string('video_status', 20)->default('NONE');
            $table->string('video_url', 512)->nullable();
            $table->string('duration_label', 16)->nullable();
            $table->foreign('module_id')->references('id')->on('modules')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lessons');
    }
};
