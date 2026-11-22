<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица webinar_poll_votes как model WebinarPollVote в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webinar_poll_votes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('webinar_id');
            $table->uuid('user_id');
            $table->integer('option_index');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->unique(['webinar_id', 'user_id'], 'webinar_poll_votes_webinar_id_user_id_key');
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('webinar_id')->references('id')->on('webinars')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webinar_poll_votes');
    }
};
