<?php

namespace Database\Seeders;

use App\Models\Assignment;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\ForumPost;
use App\Models\ForumThread;
use App\Models\Lesson;
use App\Models\Material;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\User;
use App\Models\Webinar;
use App\Services\FileStorage;
use App\Support\Passwords;
use Illuminate\Database\Seeder;

/** Тестовые пользователи и первый курс (порт backend/src/seed.ts). Повторный запуск ничего не дублирует. */
class BaseSeeder extends Seeder
{
    use RefusesProduction;

    public const PASSWORD = 'password123';

    public function run(): void
    {
        $this->refuseInProduction();
        $hash = Passwords::hash(self::PASSWORD);
        $admin = $this->user('admin@skillup.ru', 'Анна Администратор', 'ADMIN', $hash);
        $teacher = $this->user('teacher@skillup.ru', 'Иван Преподаватель', 'TEACHER', $hash);
        $student = $this->user('student@skillup.ru', 'Мария Студентова', 'STUDENT', $hash);

        // Справочники засеиваются до раннего выхода по курсу, как в Node.
        $this->call(ReferenceSeeder::class);

        if (Course::query()->where('title', 'Основы веб-разработки')->exists()) {
            $this->fillDurations();
            if ($this->command !== null) {
                $this->command->info('База уже заполнена');
            }

            return;
        }

        $course = (new Course)->forceFill(['title' => 'Основы веб-разработки', 'description' => 'React, TypeScript и современный фронтенд для студентов 18–35 лет.', 'teacher_id' => $teacher->id]);
        $course->save();
        $m1 = $course->modules()->create(['title' => 'Модуль 1. HTML и CSS', 'order_num' => 1]);
        $m2 = $course->modules()->create(['title' => 'Модуль 2. React', 'order_num' => 2]);
        $first = $m1->lessons()->create(['title' => 'Семантика HTML', 'content' => 'Изучаем семантические теги, структуру документа и доступность.', 'order_num' => 1]);
        $first->forceFill(['duration_label' => '22:00'])->save();
        $m1->lessons()->create(['title' => 'Адаптивная вёрстка', 'content' => 'Flexbox, Grid и адаптивность под планшеты.', 'order_num' => 2])->forceFill(['duration_label' => '27:30'])->save();
        $m2->lessons()->create(['title' => 'Компоненты и состояние', 'content' => 'Функциональные компоненты, хуки и поток данных.', 'order_num' => 1]);

        $quiz = (new Quiz)->forceFill(['lesson_id' => $first->id, 'title' => 'Проверка: HTML', 'passing_score' => 70]);
        $quiz->save();
        $questions = [
            ['SINGLE_CHOICE', 'Какой тег описывает основной контент страницы?', ['options' => [['id' => 'a', 'text' => '<main>', 'isCorrect' => true], ['id' => 'b', 'text' => '<div>', 'isCorrect' => false], ['id' => 'c', 'text' => '<span>', 'isCorrect' => false]]]],
            ['MULTIPLE_CHOICE', 'Выберите семантические элементы', ['options' => [['id' => 'a', 'text' => '<article>', 'isCorrect' => true], ['id' => 'b', 'text' => '<section>', 'isCorrect' => true], ['id' => 'c', 'text' => '<b>', 'isCorrect' => false]]]],
            ['MATCHING', 'Сопоставьте тег и назначение', ['matchingPairs' => [['leftId' => 'l1', 'leftText' => '<nav>', 'rightId' => 'r1', 'rightText' => 'Навигация'], ['leftId' => 'l2', 'leftText' => '<footer>', 'rightId' => 'r2', 'rightText' => 'Подвал']]]],
            ['OPEN_ANSWER', 'Как называется стандарт доступности веб-контента? (аббревиатура)', ['correctAnswers' => ['WCAG'], 'caseSensitive' => false]],
        ];
        foreach ($questions as $i => [$type, $prompt, $payload]) {
            (new Question)->forceFill(['quiz_id' => $quiz->id, 'type' => $type, 'prompt' => $prompt, 'points' => 2, 'payload' => $payload, 'order_num' => $i + 1])->save();
        }

        (new Enrollment)->forceFill(['user_id' => $student->id, 'course_id' => $course->id, 'progress' => 0])->save();
        (new Assignment)->forceFill(['lesson_id' => $first->id, 'title' => 'Домашнее задание: сверстать страницу профиля', 'description' => 'Сделайте адаптивную страницу профиля на Flexbox/Grid, приложите ссылку или файл решения.', 'max_score' => 100, 'due_date' => now('UTC')->addDays(7)])->save();

        $guide = 'Шпаргалка: семантические теги HTML — main, nav, footer, article, section.';
        FileStorage::disk()->put('materials/html-basics.txt', $guide);
        (new Material)->forceFill(['lesson_id' => $first->id, 'title' => 'Шпаргалка по HTML', 'file_url' => '/storage/materials/html-basics.txt', 'mime_type' => 'text/plain', 'size_bytes' => strlen($guide)])->save();

        $thread = (new ForumThread)->forceFill(['course_id' => $course->id, 'author_id' => $student->id, 'title' => 'Как лучше учить Grid?']);
        $thread->save();
        (new ForumPost)->forceFill(['thread_id' => $thread->id, 'author_id' => $teacher->id, 'content' => 'Начните с MDN и затем соберите макет личного кабинета.'])->save();

        $start = now(config('skillup.display_timezone'))->addDay()->utc();
        (new Webinar)->forceFill(['course_id' => $course->id, 'teacher_id' => $teacher->id, 'title' => 'Живой разбор домашних заданий', 'room_name' => 'skillup-live-html', 'start_time' => $start, 'end_time' => $start->copy()->addMinutes(90), 'is_live' => false])->save();

        $this->fillDurations();
        if ($this->command !== null) {
            $this->command->info('Добавлено: '.implode(', ', [$admin->email, $teacher->email, $student->email]));
        }
    }

    private function user(string $email, string $name, string $role, string $hash): User
    {
        $user = User::query()->where('email', $email)->first();
        if ($user !== null) {
            return $user;
        }
        $user = (new User)->forceFill(['email' => $email, 'password_hash' => $hash, 'full_name' => $name, 'role' => $role]);
        $user->save();

        return $user->refresh();
    }

    /** Длительность записей демо-курса, если она ещё не задана. */
    private function fillDurations(): void
    {
        $durations = ['Семантика HTML' => '22:00', 'Адаптивная вёрстка' => '27:30', 'Компоненты и состояние' => '29:40'];
        foreach (Lesson::query()->whereNull('duration_label')->get() as $lesson) {
            if (isset($durations[$lesson->title])) {
                $lesson->forceFill(['duration_label' => $durations[$lesson->title]])->save();
            }
        }
    }
}
