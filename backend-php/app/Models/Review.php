<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Отзыв студента о курсе (ТЗ FR-30). Все поля задаёт сервер; на сайте виден только со статусом APPROVED. */
class Review extends Model
{
    protected $fillable = [];
    protected $table = 'reviews';
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    protected function casts(): array
    {
        return ['created_at' => 'datetime', 'rating' => 'integer'];
    }
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }
}
