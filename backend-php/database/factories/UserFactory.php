<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /** Хэш пароля «password123» (bcrypt) — один на все фабричные записи, чтобы тесты не тратили время. */
    protected static ?string $passwordHash = null;

    public function definition(): array
    {
        return [
            'email' => fake()->unique()->safeEmail(),
            'password_hash' => static::$passwordHash ??= password_hash('password123', PASSWORD_BCRYPT, ['cost' => 4]),
            'full_name' => fake('ru_RU')->name(),
            'role' => 'STUDENT',
        ];
    }

    public function teacher(): static
    {
        return $this->state(fn () => ['role' => 'TEACHER']);
    }

    public function admin(): static
    {
        return $this->state(fn () => ['role' => 'ADMIN']);
    }
}
