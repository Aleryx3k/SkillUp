<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Практическая работа №16: настройка системных параметров администратором.
 * Параметры отчётности (организация, подразделение, подписант, нормативный документ) хранятся в БД
 * и переопределяют config('reports.*') без правки .env.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('settings')) {
            Schema::create('settings', function (Blueprint $table) {
                $table->string('key', 120)->primary();
                $table->text('value')->nullable();
                $table->dateTime('updated_at', 3)->useCurrent();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};
