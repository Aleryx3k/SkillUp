<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            $table->integer('duration_hours')->default(24)->after('track');
            $table->integer('price')->default(0)->after('duration_hours');
            $table->uuid('co_teacher_id')->nullable()->after('teacher_id');
            $table->foreign('co_teacher_id')->references('id')->on('users')->cascadeOnUpdate()->nullOnDelete();
        });

        Schema::table('assignments', function (Blueprint $table) {
            $table->text('auto_check_keywords')->nullable()->after('due_date');
            $table->integer('auto_check_min_length')->default(20)->after('auto_check_keywords');
        });

        Schema::table('assignment_submissions', function (Blueprint $table) {
            $table->boolean('auto_graded')->default(false)->after('feedback');
        });
    }

    public function down(): void
    {
        Schema::table('assignment_submissions', function (Blueprint $table) {
            $table->dropColumn('auto_graded');
        });

        Schema::table('assignments', function (Blueprint $table) {
            $table->dropColumn(['auto_check_keywords', 'auto_check_min_length']);
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->dropForeign(['co_teacher_id']);
            $table->dropColumn(['duration_hours', 'price', 'co_teacher_id']);
        });
    }
};
