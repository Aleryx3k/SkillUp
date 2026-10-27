<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Заявка на курс с главной страницы (ТЗ FR-29). Все поля задаёт сервер. */
class CourseApplication extends Model
{
    protected $fillable = [];
    protected $table = 'course_applications';
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }
}
