<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Демо-данные для разработки: тестовые пользователи (пароль password123 известен всем), первый курс и демо-контент.
 * В production не запускается: общеизвестные пароли у администратора и преподавателя — это открытая дверь.
 *
 *   php artisan db:seed                      — всё
 *   php artisan db:seed --class=BaseSeeder   — только пользователи и первый курс
 */
class DatabaseSeeder extends Seeder
{
    use RefusesProduction;

    public function run(): void
    {
        $this->refuseInProduction();

        $this->call([BaseSeeder::class, DemoContentSeeder::class, CategorySeeder::class, ScheduleSeeder::class]);
    }
}
