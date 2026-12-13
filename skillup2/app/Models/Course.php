<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Таблица courses (model Course в backend/prisma/schema.prisma).
 * Массово присваиваются только поля, которые присылает клиент; остальное ставит сервер.
 *
 * @property string $id
 * @property string $title
 * @property ?string $description
 * @property string $teacher_id
 * @property ?string $co_teacher_id
 * @property int $track
 * @property int $duration_hours
 * @property int $price
 * @property \Illuminate\Support\Carbon $created_at
 * @property-read \App\Models\User $teacher
 * @property-read ?\App\Models\User $coTeacher
 * @property-read \Illuminate\Database\Eloquent\Collection|\App\Models\Module[] $modules
 */
class Course extends Model
{
    protected $fillable = ['title', 'description', 'track', 'duration_hours', 'price'];
    protected $casts = [
        'created_at' => 'datetime',
        'track' => 'integer',
        'duration_hours' => 'integer',
        'price' => 'integer',
    ];
    protected $table = 'courses';
    /** Значения по умолчанию как в Prisma: объект после create содержит те же поля, что вернула бы БД. */
    protected $attributes = [
        'description' => null,
        'track' => 0,
        'duration_hours' => 24,
        'price' => 0,
    ];
    public const CREATED_AT = 'created_at';
    public const UPDATED_AT = null;
    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }
    public function coTeacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'co_teacher_id');
    }
    public function modules(): HasMany
    {
        return $this->hasMany(Module::class, 'course_id');
    }
    public function webinars(): HasMany
    {
        return $this->hasMany(Webinar::class, 'course_id');
    }
    public function forumThreads(): HasMany
    {
        return $this->hasMany(ForumThread::class, 'course_id');
    }
    public function certificates(): HasMany
    {
        return $this->hasMany(Certificate::class, 'course_id');
    }
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'course_id');
    }
    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'course_id');
    }

    /** Категории курса: направление, формат и уровень (ПР №16, фильтрация каталога). */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'category_course', 'course_id', 'category_id');
    }
}
