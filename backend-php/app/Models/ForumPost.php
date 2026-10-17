<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица forum_posts (model ForumPost в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
#[Fillable(['content'])]
class ForumPost extends Model
{
    protected $table = 'forum_posts';

    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function thread(): BelongsTo
    {
        return $this->belongsTo(ForumThread::class, 'thread_id');
    }
}
