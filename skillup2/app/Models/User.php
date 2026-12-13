<?php

namespace App\Models;

use App\Casts\JsonObject;
use App\Support\Role;
use Database\Factories\UserFactory;
use DateTimeInterface;
use App\Models\Concerns\HasUuid7;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * Пользователь (таблица users, как model User в Prisma).
 * Аутентификация — JWT (App\Http\Middleware\JwtAuthenticate), сессий и remember-токенов нет.
 * В таблице только created_at, updated_at нет (как в Prisma).
 *
 * @property string $id
 * @property string $email
 * @property string $password_hash
 * @property string $full_name
 * @property ?string $nick
 * @property string $role
 * @property bool $is_2fa_enabled
 * @property ?string $totp_secret
 * @property string $theme
 * @property string $city
 * @property ?array $widgets
 * @property ?string $bio
 * @property ?string $avatar_url
 * @property \Illuminate\Support\Carbon $created_at
 */
// Массово присваиваются только поля профиля. Роль, email, пароль и 2FA меняются явно
// в сервисах (forceFill), чтобы `fill($request->all())` не мог сделать студента админом.
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasUuid7, \App\Models\Concerns\SerializesJsonObjects;
    protected $fillable = ['full_name', 'nick', 'theme', 'city', 'widgets'];
    protected $hidden = ['password_hash', 'totp_secret'];
    protected $casts = [
        'is_2fa_enabled' => 'boolean',
        // TOTP-секрет хранится зашифрованным ключом приложения (R8 в docs/PHP_DESIGN.md).
        'totp_secret' => 'encrypted',
        // Набор виджетов — JSON-объект: пустой хранится и отдаётся как {}, а не [].
        'widgets' => JsonObject::class,
        'created_at' => 'datetime',
    ];
    public const UPDATED_AT = null;
    /** Колонка created_at — DATETIME(3): миллисекунды сохраняются, как у Prisma. */
    protected $dateFormat = 'Y-m-d H:i:s.v';
    /** @deprecated Используйте \App\Support\Role::ALL */
    public const ROLES = Role::ALL;
    protected $attributes = [
        'role' => Role::STUDENT,
        'is_2fa_enabled' => false,
        'theme' => 'auto',
        'city' => 'Москва',
    ];
    /** Пароль хранится в колонке password_hash (как в Node), а не в стандартной `password`. */
    public function getAuthPassword(): string
    {
        return (string) $this->password_hash;
    }
    protected function serializeDate(DateTimeInterface $date): string
    {
        return ApiDate::format($date);
    }
    /** Запись времени — в UTC (см. App\Models\Model::fromDateTime). */
    public function fromDateTime($value)
    {
        return empty($value) ? $value : $this->asDateTime($value)->utc()->format($this->getDateFormat());
    }
    // Связи — с теми же именами, что у model User в backend/prisma/schema.prisma.
    public function coursesTaught(): HasMany
    {
        return $this->hasMany(Course::class, 'teacher_id');
    }
    public function coCourses(): HasMany
    {
        return $this->hasMany(Course::class, 'co_teacher_id');
    }
    public function submissions(): HasMany
    {
        return $this->hasMany(QuizSubmission::class, 'student_id');
    }
    public function webinars(): HasMany
    {
        return $this->hasMany(Webinar::class, 'teacher_id');
    }
    public function forumThreads(): HasMany
    {
        return $this->hasMany(ForumThread::class, 'author_id');
    }
    public function forumPosts(): HasMany
    {
        return $this->hasMany(ForumPost::class, 'author_id');
    }
    public function certificates(): HasMany
    {
        return $this->hasMany(Certificate::class, 'user_id');
    }
    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'user_id');
    }
    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class, 'user_id');
    }
    public function assignmentSubmissions(): HasMany
    {
        return $this->hasMany(AssignmentSubmission::class, 'student_id');
    }
    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'user_id');
    }
    public function webinarAttendance(): HasMany
    {
        return $this->hasMany(WebinarAttendance::class, 'user_id');
    }
    public function eventRsvps(): HasMany
    {
        return $this->hasMany(EventRsvp::class, 'user_id');
    }
    public function labCompletions(): HasMany
    {
        return $this->hasMany(LabCompletion::class, 'user_id');
    }
    public function lessonNotes(): HasMany
    {
        return $this->hasMany(LessonNote::class, 'user_id');
    }
    public function activityDays(): HasMany
    {
        return $this->hasMany(ActivityDay::class, 'user_id');
    }
    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class, 'user_id');
    }
    public function pollVotes(): HasMany
    {
        return $this->hasMany(WebinarPollVote::class, 'user_id');
    }
    // taughtCourses() удалён: дубль coursesTaught() (строка 75).
}
