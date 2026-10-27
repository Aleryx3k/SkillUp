<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица video_keys (model VideoKey в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
class VideoKey extends Model
{
    protected $fillable = [];
    protected $hidden = ['key_hex'];
    protected $casts = [
        'key_hex' => 'encrypted',
        'created_at' => 'datetime',
    ];
    protected $table = 'video_keys';
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class, 'lesson_id');
    }
}
