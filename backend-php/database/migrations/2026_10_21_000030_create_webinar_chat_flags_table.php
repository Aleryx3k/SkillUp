<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Баны и мьюты чата вебинара (раньше жили только в памяти процесса Node и терялись при перезапуске). target — идентификатор
 * участника (id пользователя или имя гостя), как в протоколе чата. Таблицы нет в схеме Postgres: осознанное отличие.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webinar_chat_flags', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('webinar_id');
            $table->string('kind', 10); // mute | ban
            $table->string('target', 80);
            $table->dateTime('created_at', 3)->useCurrent();
            $table->unique(['webinar_id', 'kind', 'target'], 'webinar_chat_flags_unique');
            $table->foreign('webinar_id')->references('id')->on('webinars')->cascadeOnUpdate()->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webinar_chat_flags');
    }
};
