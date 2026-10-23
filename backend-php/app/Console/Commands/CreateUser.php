<?php

namespace App\Console\Commands;

use App\Http\Controllers\Api\AuthController;
use App\Models\User;
use App\Support\Passwords;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

/**
 * Создание пользователя из консоли: единственный способ завести первого администратора или преподавателя на чистой
 * установке (сид с демо-пользователями в production не запускается, а регистрация создаёт только студентов).
 *
 *   php artisan skillup:create-user admin@example.com "Анна Иванова" --role=ADMIN
 *   php artisan skillup:create-user teacher@example.com "Пётр Сидоров" --role=TEACHER --password="..."
 *
 * Без --password пароль спрашивается (ввод скрыт); без терминала (скрипт, `docker compose exec -T`, ключ --no-interaction)
 * он генерируется и один раз выводится на экран. Администратору и преподавателю нужен пароль не короче 10 символов.
 */
class CreateUser extends Command
{
    protected $signature = 'skillup:create-user {email : Почта (логин)} {name : Имя и фамилия} {--role=ADMIN : ADMIN, TEACHER или STUDENT} {--password= : Пароль (если не задан, спросит или сгенерирует)}';

    protected $description = 'Создать пользователя (первый администратор или преподаватель на чистой установке)';

    private const ROLES = ['ADMIN', 'TEACHER', 'STUDENT'];

    private const STAFF_MIN_PASSWORD = 10;

    public function handle(): int
    {
        $email = AuthController::normalizeEmail($this->argument('email'));
        $name = trim((string) $this->argument('name'));
        $role = strtoupper((string) $this->option('role'));

        if (! in_array($role, self::ROLES, true)) {
            $this->error('Роль должна быть ADMIN, TEACHER или STUDENT.');

            return self::FAILURE;
        }
        if (Validator::make(['email' => $email], ['email' => 'required|email|max:255'])->fails()) {
            $this->error('Некорректный адрес почты.');

            return self::FAILURE;
        }
        if ($name === '' || mb_strlen($name) > 255) {
            $this->error('Имя обязательно, не длиннее 255 символов.');

            return self::FAILURE;
        }
        if (User::query()->where('email', $email)->exists()) {
            $this->error("Пользователь {$email} уже есть. Существующих эта команда не меняет.");

            return self::FAILURE;
        }

        $generated = false;
        $password = (string) ($this->option('password') ?? '');
        if ($password === '') {
            // Спрашиваем только у живого терминала: в скрипте и в `docker compose exec -T` (stdin — не терминал) ждать ввода нельзя.
            if ($this->input->isInteractive() && defined('STDIN') && stream_isatty(STDIN)) {
                $password = (string) $this->secret('Пароль (ввод скрыт)');
            } else {
                $password = bin2hex(random_bytes(9));
                $generated = true;
            }
        }
        $min = $role === 'STUDENT' ? Passwords::MIN_LENGTH : self::STAFF_MIN_PASSWORD;
        if ($error = AuthController::passwordError($password, 'Пароль')) {
            $this->error($error.'.');

            return self::FAILURE;
        }
        if (Passwords::length($password) < $min) {
            $this->error("Для роли {$role} пароль должен быть не короче {$min} символов.");

            return self::FAILURE;
        }

        (new User)->forceFill(['email' => $email, 'password_hash' => Passwords::hash($password), 'full_name' => $name, 'role' => $role])->save();

        $this->info("Создан: {$email} ({$role}).");
        if ($generated) {
            $this->warn("Пароль (показан один раз, сохраните его): {$password}");
        }

        return self::SUCCESS;
    }
}
