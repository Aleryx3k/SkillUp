<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица webinar_messages как model WebinarMessage в backend/prisma/schema.prisma: те же имена колонок,
 * типы, значения по умолчанию, уникальные индексы и внешние ключи (ON DELETE как в Prisma).
 * Сверка с Postgres: php artisan skillup:schema-diff.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webinar_messages', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('webinar_id');
            $table->uuid('user_id')->nullable();
            $table->string('author_name', 255);
            $table->string('role', 20)->default('STUDENT');
            $table->mediumText('text');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->dateTime('deleted_at', 3)->nullable();
            $table->index(['webinar_id', 'created_at'], 'webinar_messages_webinar_id_created_at_idx');
            $table->foreign('webinar_id')->references('id')->on('webinars')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webinar_messages');
    }
};
