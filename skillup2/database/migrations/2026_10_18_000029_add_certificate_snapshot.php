<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Сертификат запоминает ФИО и название курса на момент выдачи (решение владельца): проверка по коду после смены имени
 * или переименования курса показывает то, что напечатано в PDF. У старых строк значения пустые — проверка берёт текущие.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('certificates', function (Blueprint $table) {
            $table->string('student_name', 255)->nullable()->after('pdf_s3_url');
            $table->string('course_title', 255)->nullable()->after('student_name');
        });
    }

    public function down(): void
    {
        Schema::table('certificates', function (Blueprint $table) {
            $table->dropColumn(['student_name', 'course_title']);
        });
    }
};
