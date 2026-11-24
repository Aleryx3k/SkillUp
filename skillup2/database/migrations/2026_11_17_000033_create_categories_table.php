<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Практическая работа №16: категории и классификаторы предметной области.
 * Иерархия «родитель → дети» (parent_id), три вида справочника (kind), связь с курсами (category_course).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('categories')) {
            Schema::create('categories', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->uuid('parent_id')->nullable();
                $table->string('name', 120);
                $table->string('slug', 140)->unique('categories_slug_key');
                $table->string('kind', 40)->default('DIRECTION');
                $table->text('description')->nullable();
                $table->unsignedSmallInteger('order_num')->default(0);
                $table->dateTime('created_at', 3)->useCurrent();

                $table->index(['parent_id', 'order_num'], 'categories_parent_order_idx');
                $table->index('kind', 'categories_kind_idx');
            });

            // Ссылка на себя добавляется отдельно: MySQL не принимает внешний ключ на ту же таблицу
            // в одном CREATE TABLE, если индекс ещё не создан.
            Schema::table('categories', function (Blueprint $table) {
                $table->foreign('parent_id')->references('id')->on('categories')->cascadeOnUpdate()->cascadeOnDelete();
            });
        }

        if (! Schema::hasTable('category_course')) {
            Schema::create('category_course', function (Blueprint $table) {
                $table->uuid('course_id');
                $table->uuid('category_id');
                $table->primary(['course_id', 'category_id']);
                $table->foreign('course_id')->references('id')->on('courses')->cascadeOnUpdate()->cascadeOnDelete();
                $table->foreign('category_id')->references('id')->on('categories')->cascadeOnUpdate()->cascadeOnDelete();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('category_course');
        Schema::dropIfExists('categories');
    }
};
