<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица modules (model Module в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 */
class Module extends Model
{
    protected $fillable = ['title', 'order_num'];
    protected $casts = [
        'order_num' => 'integer',
    ];
    protected $table = 'modules';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'order_num' => 1,
    ];
    public $timestamps = false;
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }
    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class, 'module_id');
    }
}
