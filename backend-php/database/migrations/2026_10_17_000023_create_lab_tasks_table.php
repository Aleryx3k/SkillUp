<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица lab_tasks как model LabTask в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lab_tasks', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('code', 20)->collation('utf8mb4_bin');
            $table->string('title', 255);
            $table->mediumText('hint')->nullable();
            $table->integer('order_num')->default(1);
            $table->integer('reward_xp')->default(25);
            $table->unique(['code'], 'lab_tasks_code_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lab_tasks');
    }
};
