<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Таблица users как model User в backend/prisma/schema.prisma (имена колонок те же).
 * Отличия: totp_secret — TEXT, потому что хранится зашифрованным (R8 в docs/PHP_DESIGN.md);
 * таблиц сессий и сброса пароля Laravel нет — API работает на JWT.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('email', 255)->unique();
            $table->string('password_hash', 255);
            $table->string('full_name', 255);
            $table->string('role', 20)->default('STUDENT');
            $table->boolean('is_2fa_enabled')->default(false);
            $table->text('totp_secret')->nullable();
            $table->dateTime('created_at', 3)->useCurrent();

            // Личные настройки кабинета: ник в рейтинге, тема, город, набор виджетов.
            $table->string('nick', 20)->nullable();
            $table->string('theme', 10)->default('auto');
            $table->string('city', 60)->default('Москва');
            $table->json('widgets')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
