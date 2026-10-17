<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица lessons (model Lesson в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
#[Fillable(['title', 'content', 'order_num'])]
class Lesson extends Model
{
    protected $table = 'lessons';

    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'content' => null,
        'video_s3_key' => null,
        'hls_playlist_url' => null,
        'subtitles_vtt_url' => null,
        'order_num' => 1,
        'video_error' => null,
        'video_status' => 'NONE',
        'video_url' => null,
        'duration_label' => null,
    ];

    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'order_num' => 'integer',
        ];
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(Module::class, 'module_id');
    }

    public function quizzes(): HasMany
    {
        return $this->hasMany(Quiz::class, 'lesson_id');
    }

    public function progress(): HasMany
    {
        return $this->hasMany(LessonProgress::class, 'lesson_id');
    }

    public function videoKeys(): HasMany
    {
        return $this->hasMany(VideoKey::class, 'lesson_id');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(Assignment::class, 'lesson_id');
    }

    public function materials(): HasMany
    {
        return $this->hasMany(Material::class, 'lesson_id');
    }

    public function notes(): HasMany
    {
        return $this->hasMany(LessonNote::class, 'lesson_id');
    }
}
