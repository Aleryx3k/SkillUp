<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица lessons (model Lesson в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 *
 * @property string $id
 * @property string $module_id
 * @property string $title
 * @property ?string $content
 * @property int $order_num
 * @property ?string $video_s3_key
 * @property ?string $hls_playlist_url
 * @property ?string $subtitles_vtt_url
 * @property ?string $video_error
 * @property string $video_status
 * @property ?string $video_url
 * @property ?string $duration_label
 * @property-read \App\Models\Module $module
 */
class Lesson extends Model
{
    protected $fillable = ['title', 'content', 'order_num'];
    protected $casts = [
        'order_num' => 'integer',
    ];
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
