<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Публичная часть из брифа заказчика (ТЗ, FR-29…FR-34): портфолио преподавателей (users.bio), отзывы, заявки на курс,
 * обращения в техподдержку. В Node-версии этих таблиц не было, поэтому сверка с Postgres (skillup:schema-diff) их
 * не касается: они описаны только здесь. Статусы защищены CHECK-ограничениями, как роли и статус видео.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->text('bio')->nullable();
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('user_id');
            $table->uuid('course_id');
            $table->unsignedTinyInteger('rating');
            $table->text('body');
            $table->string('status', 20)->default('PENDING');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->unique(['user_id', 'course_id'], 'reviews_user_id_course_id_key');
            $table->index(['status', 'created_at'], 'reviews_status_created_at_idx');
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreign('course_id')->references('id')->on('courses')->cascadeOnUpdate()->cascadeOnDelete();
        });

        Schema::create('course_applications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 255);
            $table->string('email', 255);
            $table->string('phone', 40)->nullable();
            $table->uuid('course_id')->nullable();
            $table->text('message')->nullable();
            $table->string('status', 20)->default('NEW');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->index(['status', 'created_at'], 'course_applications_status_created_at_idx');
            $table->index(['email', 'course_id'], 'course_applications_email_course_idx');
            $table->foreign('course_id')->references('id')->on('courses')->cascadeOnUpdate()->nullOnDelete();
        });

        Schema::create('support_tickets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            // Секрет гостя: по нему он читает свой диалог и пишет в него (входа в систему у гостя нет).
            $table->string('token', 64)->unique('support_tickets_token_key');
            $table->string('name', 255);
            $table->string('email', 255);
            $table->string('status', 20)->default('OPEN');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->dateTime('updated_at', 3)->useCurrent();
            $table->index(['status', 'updated_at'], 'support_tickets_status_updated_at_idx');
        });

        Schema::create('support_messages', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('ticket_id');
            $table->string('author', 10); // USER или STAFF
            $table->text('body');
            $table->dateTime('created_at', 3)->useCurrent();
            $table->index(['ticket_id', 'created_at'], 'support_messages_ticket_created_at_idx');
            $table->foreign('ticket_id')->references('id')->on('support_tickets')->cascadeOnUpdate()->cascadeOnDelete();
        });

        DB::statement('ALTER TABLE `reviews` ADD CONSTRAINT `reviews_rating_check` CHECK (`rating` BETWEEN 1 AND 5)');
        DB::statement("ALTER TABLE `reviews` ADD CONSTRAINT `reviews_status_check` CHECK (`status` IN ('PENDING', 'APPROVED', 'HIDDEN'))");
        DB::statement("ALTER TABLE `course_applications` ADD CONSTRAINT `course_applications_status_check` CHECK (`status` IN ('NEW', 'DONE'))");
        DB::statement("ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_status_check` CHECK (`status` IN ('OPEN', 'CLOSED'))");
        DB::statement("ALTER TABLE `support_messages` ADD CONSTRAINT `support_messages_author_check` CHECK (`author` IN ('USER', 'STAFF'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('support_messages');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('course_applications');
        Schema::dropIfExists('reviews');
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('bio'));
    }
};
