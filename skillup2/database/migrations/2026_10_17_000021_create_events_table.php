<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица events как model Event в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('title', 255);
            $table->string('kind', 40);
            $table->dateTime('start_at', 3);
            $table->string('place', 60)->default('Вебинар');
            $table->integer('capacity')->default(0);
            $table->integer('seed_count')->default(0);
            $table->dateTime('created_at', 3)->useCurrent();
            $table->index(['start_at'], 'events_start_at_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
