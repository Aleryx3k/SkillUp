<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Таблица certificates (model Certificate в backend/prisma/schema.prisma).
 * Все поля задаёт сервер (как в Node): массово ничего не присваивается.
 */
class Certificate extends Model
{
    protected $fillable = [];
    protected $hidden = ['student_name', 'course_title'];
    protected $casts = [
        'issued_at' => 'datetime',
    ];
    protected $table = 'certificates';
    public const CREATED_AT = 'issued_at';
    public const UPDATED_AT = null;
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
