<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица event_rsvps как model EventRsvp в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('event_rsvps', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('event_id');
            $table->uuid('user_id');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->unique(['event_id', 'user_id'], 'event_rsvps_event_id_user_id_key');
            $table->foreign('event_id')->references('id')->on('events')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('event_rsvps');
    }
};
