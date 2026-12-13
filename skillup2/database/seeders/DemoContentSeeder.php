<?php

namespace Database\Seeders;

use App\Models\ActivityDay;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Event;
use App\Models\EventRsvp;
use App\Models\ForumPost;
use App\Models\ForumThread;
use App\Models\LabCompletion;
use App\Models\LabTask;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Material;
use App\Models\Module;
use App\Models\Notification;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\QuizSubmission;
use App\Models\Review;
use App\Models\User;
use App\Models\Webinar;
use App\Services\CertificatePdf;
use App\Services\FileStorage;
use App\Services\VideoPipeline;
use App\Support\Passwords;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

/**
 * Демо-контент по макету SkillUp: курсы, уроки, тесты, задания, вебинары, форум, материалы, студенты с прогрессом
 * и рейтингом (порт backend/src/seedContent.ts; данные — в data/demo-content.json, выгруженном из него).
 * Идемпотентен: что уже есть (по email, названию, комнате), повторно не создаётся.
 */
class DemoContentSeeder extends Seeder
{
    use RefusesProduction;

    private array $report = [];

    /** @var array<string, User> */
    private array $users = [];

    /** @var array<string, array{id: string, title: string, lessons: list<array{id: string, title: string}>}> */
    private array $courses = [];

    public function run(): void
    {
        $this->refuseInProduction();
        $d = json_decode(file_get_contents(__DIR__.'/data/demo-content.json'), true, 512, JSON_THROW_ON_ERROR);
        $hash = Passwords::hash(BaseSeeder::PASSWORD);
        $tz = config('skillup.display_timezone');

        $teacherBios = [
            'teacher@skillup.ru' => 'Fullstack-разработчик и архитектор веб-приложений с 9-летним опытом на PHP/Laravel, TypeScript, Python и Real-time WebSocket. Ведущий методист SkillUp.',
            'dmitry@skillup.ru' => 'Senior Frontend & DevOps инженер. Специализируется на React, HTML/CSS, Docker, Linux и построении надёжных CI/CD-процессов.',
            'alexander@skillup.ru' => 'Database Architect и Lead QA Engineer. Проектирует высоконагруженные SQL-базы данных, автоматизирует тестирование и аудит безопасности.',
            'elena@skillup.ru' => 'Lead Product Designer с опытом в финтехе и EdTech. Проводит UX-исследования, строит дизайн-системы и обучает прототипированию в Figma.',
        ];

        foreach ($d['TEACHERS'] as $t) {
            $u = $this->user($t['email'], $t['name'], 'TEACHER', $hash);
            if (isset($teacherBios[$t['email']]) && $u->bio !== $teacherBios[$t['email']]) {
                $u->forceFill(['bio' => $teacherBios[$t['email']]])->save();
            }
            $this->users[$t['email']] = $u;
        }
        foreach ($d['STUDENTS'] as $s) {
            $new = ! User::query()->where('email', $s['email'])->exists();
            $this->users[$s['email']] = $this->user($s['email'], $s['name'], 'STUDENT', $hash);
            $new && $this->bump('студентов');
        }
        $admin = User::query()->where('email', 'admin@skillup.ru')->first();
        $mainTeacher = $this->users['teacher@skillup.ru'];

        // Распределение 20 курсов (5/5/5/5), часы, стоимость и со-преподаватель Иван на 8 курсах.
        $coursePlan = [
            'Основы веб-разработки' => ['teacher' => 'teacher@skillup.ru', 'co' => null, 'hours' => 36, 'price' => 0],
            'Python для начинающих' => ['teacher' => 'teacher@skillup.ru', 'co' => null, 'hours' => 40, 'price' => 0],
            'PHP и Laravel: бэкенд-разработка' => ['teacher' => 'teacher@skillup.ru', 'co' => null, 'hours' => 56, 'price' => 11900],
            'TypeScript на практике' => ['teacher' => 'teacher@skillup.ru', 'co' => null, 'hours' => 32, 'price' => 7900],
            'REST API и WebSocket в реальном времени' => ['teacher' => 'teacher@skillup.ru', 'co' => null, 'hours' => 48, 'price' => 12900],

            'HTML и CSS с нуля' => ['teacher' => 'dmitry@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 24, 'price' => 0],
            'JavaScript и React' => ['teacher' => 'dmitry@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 52, 'price' => 10900],
            'Git и командная работа' => ['teacher' => 'dmitry@skillup.ru', 'co' => null, 'hours' => 16, 'price' => 0],
            'Docker и Linux для разработчика' => ['teacher' => 'dmitry@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 36, 'price' => 8900],
            'Алгоритмы и структуры данных' => ['teacher' => 'dmitry@skillup.ru', 'co' => null, 'hours' => 44, 'price' => 9900],

            'SQL и базы данных' => ['teacher' => 'alexander@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 32, 'price' => 6900],
            'Проектирование БД и оптимизация SQL' => ['teacher' => 'alexander@skillup.ru', 'co' => null, 'hours' => 40, 'price' => 9500],
            'Тестирование ПО и автотесты (QA)' => ['teacher' => 'alexander@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 48, 'price' => 10900],
            'Информационная безопасность веб-приложений' => ['teacher' => 'alexander@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 38, 'price' => 11500],
            'Аналитика данных и BI-дашборды' => ['teacher' => 'alexander@skillup.ru', 'co' => null, 'hours' => 42, 'price' => 10500],

            'UI/UX-дизайн: основы' => ['teacher' => 'elena@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 30, 'price' => 6500],
            'Figma: прототипы и анимации' => ['teacher' => 'elena@skillup.ru', 'co' => null, 'hours' => 28, 'price' => 5900],
            'Дизайн-системы и UI-киты в Figma' => ['teacher' => 'elena@skillup.ru', 'co' => 'teacher@skillup.ru', 'hours' => 36, 'price' => 8900],
            'Дизайн мобильных приложений' => ['teacher' => 'elena@skillup.ru', 'co' => null, 'hours' => 44, 'price' => 11900],
            'Продуктовый дизайн и UX-исследования' => ['teacher' => 'elena@skillup.ru', 'co' => null, 'hours' => 64, 'price' => 14900],
        ];

        foreach ($d['COURSES'] as $c) {
            $plan = $coursePlan[$c['title']] ?? ['teacher' => $c['teacher'], 'co' => null, 'hours' => 24, 'price' => 0];
            $ownerId = $this->users[$plan['teacher']]->id;
            $coTeacherId = $plan['co'] !== null ? $this->users[$plan['co']]->id : null;
            $course = Course::query()->where('title', $c['title'])->first();
            if ($course === null) {
                $course = (new Course)->forceFill([
                    'title' => $c['title'],
                    'description' => $c['description'],
                    'track' => $c['track'],
                    'teacher_id' => $ownerId,
                    'co_teacher_id' => $coTeacherId,
                    'duration_hours' => $plan['hours'],
                    'price' => $plan['price'],
                ]);
                $course->save();
                foreach ($c['modules'] as $mi => $m) {
                    $module = (new Module)->forceFill(['course_id' => $course->id, 'title' => $m['title'], 'order_num' => $mi + 1]);
                    $module->save();
                    foreach ($m['lessons'] as $li => $l) {
                        $points = implode("\n", array_map(fn ($p) => '• '.$p, explode('|', $l['points'])));
                        (new Lesson)->forceFill(['module_id' => $module->id, 'title' => $l['title'], 'order_num' => $li + 1, 'duration_label' => $l['dur'],
                            'content' => "{$l['text']}\n\n{$points}\n\nПрактика: {$l['task']}"])->save();
                    }
                }
                $this->bump('курсов');
            } else {
                $course->forceFill([
                    'teacher_id' => $ownerId,
                    'co_teacher_id' => $coTeacherId,
                    'duration_hours' => $plan['hours'],
                    'price' => $plan['price'],
                ])->save();
            }
            $this->courses[$c['key']] = $this->courseInfo($course);
        }
        $base = Course::query()->where('title', $d['BASE_COURSE'])->first();
        if ($base !== null) {
            $basePlan = $coursePlan[$d['BASE_COURSE']] ?? ['teacher' => 'teacher@skillup.ru', 'co' => null, 'hours' => 36, 'price' => 0];
            $base->forceFill([
                'teacher_id' => $this->users[$basePlan['teacher']]->id,
                'co_teacher_id' => $basePlan['co'] !== null ? $this->users[$basePlan['co']]->id : null,
                'duration_hours' => $basePlan['hours'],
                'price' => $basePlan['price'],
            ])->save();
            $this->courses[$d['BASE_COURSE']] = $this->courseInfo($base);
        }

        // Задания по урокам (по одному на урок из конспекта) + ключевые слова для автопроверки.
        foreach ($d['COURSES'] as $c) {
            $flat = array_merge(...array_map(fn ($m) => $m['lessons'], $c['modules']));
            foreach ($flat as $i => $l) {
                $lessonId = $this->courses[$c['key']]['lessons'][$i]['id'] ?? null;
                $title = 'Задание: '.$l['title'];
                if ($lessonId === null) {
                    continue;
                }
                $keywords = $this->extractKeywords($l['title'].' '.$l['task']);
                $existing = Assignment::query()->where('lesson_id', $lessonId)->where('title', $title)->first();
                if ($existing !== null) {
                    if ($existing->auto_check_keywords === null && $keywords !== []) {
                        $existing->forceFill([
                            'auto_check_keywords' => $keywords,
                            'auto_check_min_length' => 20,
                        ])->save();
                    }
                    continue;
                }
                (new Assignment)->forceFill([
                    'lesson_id' => $lessonId,
                    'title' => $title,
                    'description' => $l['task'],
                    'max_score' => 100,
                    'due_date' => now('UTC')->addDays(7 + $i * 3),
                    'auto_check_keywords' => $keywords !== [] ? $keywords : null,
                    'auto_check_min_length' => 20,
                ])->save();
                $this->bump('заданий');
            }
        }

        // Тесты.
        foreach ($d['TESTS'] as $t) {
            $lessonId = $this->courses[$t['course']]['lessons'][$t['lesson']]['id'] ?? null;
            if ($lessonId === null || Quiz::query()->where('lesson_id', $lessonId)->where('title', $t['title'])->exists()) {
                continue;
            }
            $quiz = (new Quiz)->forceFill(['lesson_id' => $lessonId, 'title' => $t['title'], 'passing_score' => 70]);
            $quiz->save();
            foreach ($t['q'] as $i => $q) {
                (new Question)->forceFill(['quiz_id' => $quiz->id, 'order_num' => $i + 1] + $this->question($q))->save();
            }
            $this->bump('тестов');
        }

        // Материалы (текстовые файлы в хранилище).
        foreach ($d['LIB'] as $m) {
            $lessonId = $this->courses[$m['course']]['lessons'][$m['lesson']]['id'] ?? null;
            if ($lessonId === null || Material::query()->where('lesson_id', $lessonId)->where('title', $m['title'])->exists()) {
                continue;
            }
            $body = "{$m['title']}\n\n{$m['text']}\n";
            FileStorage::disk()->put("materials/lib-{$m['id']}.txt", $body);
            (new Material)->forceFill(['lesson_id' => $lessonId, 'title' => $m['title'], 'file_url' => "/storage/materials/lib-{$m['id']}.txt", 'mime_type' => 'text/plain', 'size_bytes' => strlen($body)])->save();
            $this->bump('материалов');
        }

        // Вебинары.
        foreach ($d['WEBINARS'] as $w) {
            $course = $this->courses[$w['course']] ?? null;
            $room = 'skillup-'.$w['id'];
            if ($course === null) {
                continue;
            }
            $existingWebinar = Webinar::query()->where('room_name', $room)->first();
            if ($existingWebinar !== null) {
                if ($existingWebinar->teacher_id !== $mainTeacher->id) {
                    $existingWebinar->forceFill(['teacher_id' => $mainTeacher->id])->save();
                }
                continue;
            }
            [$h, $min] = array_map('intval', explode(':', $w['t']));
            $start = CarbonImmutable::now($tz)->addDays($w['o'])->setTime($h, $min)->utc();
            (new Webinar)->forceFill(['course_id' => $course['id'], 'teacher_id' => $this->users[$w['teacher']]->id, 'title' => $w['n'], 'room_name' => $room, 'start_time' => $start, 'end_time' => $start->addMinutes($w['min']), 'is_live' => false])->save();
            $this->bump('вебинаров');
        }

        // Форум.
        foreach ($d['FORUM'] as $f) {
            $course = $this->courses[$f['course']] ?? null;
            if ($course === null || ForumThread::query()->where('course_id', $course['id'])->where('title', $f['title'])->exists()) {
                continue;
            }
            $thread = (new ForumThread)->forceFill(['course_id' => $course['id'], 'author_id' => $this->users[$f['author']]->id, 'title' => $f['title'], 'is_resolved' => $f['ok']]);
            $thread->save();
            $n = count($f['replies']);
            foreach ($f['replies'] as $i => [$who, $content]) {
                (new ForumPost)->forceFill(['thread_id' => $thread->id, 'author_id' => $this->users[$who]->id, 'content' => $content, 'created_at' => now('UTC')->subHours($n - $i)])->save();
            }
            $this->bump('тем форума');
        }

        // Записи на курсы и прогресс по урокам.
        foreach ($d['STUDENTS'] as $s) {
            $uid = $this->users[$s['email']]->id;
            foreach ($d['PROGRESS'][$s['email']] ?? [] as $key => $done) {
                $course = $this->courses[$key] ?? null;
                if ($course === null) {
                    continue;
                }
                $total = count($course['lessons']);
                $n = min($done, $total);
                $progress = $total ? (int) round($n / $total * 100) : 0;
                if (! Enrollment::query()->where('user_id', $uid)->where('course_id', $course['id'])->exists()) {
                    (new Enrollment)->forceFill(['user_id' => $uid, 'course_id' => $course['id'], 'progress' => $progress, 'completed' => $progress >= 100])->save();
                    $this->bump('записей на курсы');
                }
                foreach (array_slice($course['lessons'], 0, $n) as $l) {
                    if (! LessonProgress::query()->where('user_id', $uid)->where('lesson_id', $l['id'])->exists()) {
                        (new LessonProgress)->forceFill(['user_id' => $uid, 'lesson_id' => $l['id'], 'completed' => true])->save();
                    }
                }
            }
        }
        // Остальные студенты тоже записаны на «Основы веб-разработки» — для форума и рейтинга.
        if ($base !== null) {
            foreach (array_slice($d['STUDENTS'], 1, 4) as $s) {
                $uid = $this->users[$s['email']]->id;
                if (! Enrollment::query()->where('user_id', $uid)->where('course_id', $base->id)->exists()) {
                    (new Enrollment)->forceFill(['user_id' => $uid, 'course_id' => $base->id, 'progress' => 0])->save();
                }
            }
        }

        // Результаты тестов (для аналитики и рейтинга).
        foreach ($d['STUDENTS'] as $s) {
            $uid = $this->users[$s['email']]->id;
            $k = 0;
            foreach ($d['PROGRESS'][$s['email']] ?? [] as $key => $done) {
                if ($done < 2 || ! isset($this->courses[$key])) {
                    continue;
                }
                // Порядок по урокам курса: баллы зависят от номера результата, и от случайных UUID они зависеть не должны.
                $lessonOrder = array_flip(array_column($this->courses[$key]['lessons'], 'id'));
                $quizzes = Quiz::query()->whereIn('lesson_id', array_keys($lessonOrder))->orderBy('title')->get()->sortBy(fn ($q) => $lessonOrder[$q->lesson_id])->values();
                foreach ($quizzes as $q) {
                    if (QuizSubmission::query()->where('quiz_id', $q->id)->where('student_id', $uid)->exists()) {
                        continue;
                    }
                    $score = max(20, min(100, $s['base'] + (($k * 7) % 21) - 10));
                    $k++;
                    (new QuizSubmission)->forceFill(['quiz_id' => $q->id, 'student_id' => $uid, 'score' => $score, 'passed' => $score >= $q->passing_score, 'answers_payload' => new \stdClass, 'submitted_at' => now('UTC')->subDays($k)])->save();
                    $this->bump('результатов тестов');
                }
            }
        }

        // Сдачи заданий.
        foreach ($d['SUBMISSIONS'] as [$email, $key, $idx, $content, $score, $feedback]) {
            $lessonId = $this->courses[$key]['lessons'][$idx]['id'] ?? null;
            if ($lessonId === null) {
                continue;
            }
            $assignment = Assignment::query()->where('lesson_id', $lessonId)->orderBy('title')->first();
            $studentId = $this->users[$email]->id;
            if ($assignment === null || AssignmentSubmission::query()->where('assignment_id', $assignment->id)->where('student_id', $studentId)->exists()) {
                continue;
            }
            (new AssignmentSubmission)->forceFill(['assignment_id' => $assignment->id, 'student_id' => $studentId, 'content' => $content, 'status' => $score === null ? 'SUBMITTED' : 'GRADED',
                'score' => $score, 'feedback' => $feedback ?: null, 'graded_at' => $score === null ? null : now('UTC')->subDay()])->save();
            $this->bump('сдач заданий');
        }

        // Серия активности, практика, события.
        $labTasks = LabTask::query()->get();
        $events = Event::query()->orderBy('start_at')->get();
        $today = CarbonImmutable::now($tz);
        foreach ($d['STUDENTS'] as $i => $s) {
            $uid = $this->users[$s['email']]->id;
            for ($day = 1; $day <= $s['streak']; $day++) {
                $date = CarbonImmutable::create($today->year, $today->month, $today->day, 0, 0, 0, 'UTC')->subDays($day)->toDateString();
                if (! ActivityDay::query()->where('user_id', $uid)->whereDate('day', $date)->exists()) {
                    (new ActivityDay)->forceFill(['user_id' => $uid, 'day' => $date])->save();
                }
            }
            foreach ($s['lab'] as $code) {
                $task = $labTasks->firstWhere('code', $code);
                if ($task !== null && ! LabCompletion::query()->where('task_id', $task->id)->where('user_id', $uid)->exists()) {
                    (new LabCompletion)->forceFill(['task_id' => $task->id, 'user_id' => $uid])->save();
                }
            }
            foreach ($events->take(($i % 3) + 1) as $e) {
                if (! EventRsvp::query()->where('event_id', $e->id)->where('user_id', $uid)->exists()) {
                    (new EventRsvp)->forceFill(['event_id' => $e->id, 'user_id' => $uid])->save();
                }
            }
        }

        // Уведомления Марии.
        $maria = $this->users['student@skillup.ru']->id;
        if (Notification::query()->where('user_id', $maria)->count() < 3) {
            $web = Webinar::query()->where('room_name', 'skillup-u1')->first();
            $rows = [
                ['WEBINAR_NEW', 'Новый вебинар: Разбор домашних заданий по Python', 'Сегодня в 19:00', $web ? "/webinars/{$web->id}" : null, false],
                ['ASSIGNMENT_GRADED', 'Задание проверено: Условия и циклы', 'Оценка: 78/100. Отзыв: Работает. В следующий раз выведите и множитель.', '/courses', true],
                ['ASSIGNMENT_NEW', 'Новое задание: Функции', 'Напишите функцию area(w, h)', '/courses', false],
            ];
            foreach ($rows as [$type, $title, $body, $link, $read]) {
                (new Notification)->forceFill(['user_id' => $maria, 'type' => $type, 'title' => $title, 'body' => $body, 'link' => $link, 'is_read' => $read])->save();
            }
            $this->bump('уведомлений', 3);
        }

        // Отзывы студентов (одобренные для публичного каталога).
        foreach ($d['REVIEWS'] ?? [] as $rev) {
            [$email, $key, $rating, $body] = $rev;
            $course = $this->courses[$key] ?? null;
            $student = $this->users[$email] ?? null;
            if ($course === null || $student === null) {
                continue;
            }
            if (Review::query()->where('user_id', $student->id)->where('course_id', $course['id'])->exists()) {
                continue;
            }
            (new Review)->forceFill([
                'user_id' => $student->id,
                'course_id' => $course['id'],
                'rating' => (int) $rating,
                'body' => (string) $body,
                'status' => 'APPROVED',
            ])->save();
            $this->bump('отзывов');
        }

        // Демо-видео первых уроков ключевых курсов (для плеера с водяным знаком).
        $demoVideo = __DIR__.'/data/demo-lesson.webm';
        if (is_file($demoVideo)) {
            $bytes = file_get_contents($demoVideo);
            if ($bytes !== false && $bytes !== '') {
                $pipeline = app(VideoPipeline::class);
                foreach (['py', 'sql', 'web'] as $courseKey) {
                    $lessonId = $this->courses[$courseKey]['lessons'][0]['id'] ?? null;
                    if ($lessonId === null) {
                        continue;
                    }
                    $lesson = Lesson::query()->find($lessonId);
                    if ($lesson === null) {
                        continue;
                    }
                    $hasFile = $lesson->video_s3_key !== null && $lesson->video_s3_key !== '' && FileStorage::disk()->exists($lesson->video_s3_key);
                    if ($hasFile && $lesson->video_status === 'READY') {
                        continue;
                    }
                    $key = "videos/{$lesson->id}/demo-lesson.webm";
                    FileStorage::disk()->put($key, $bytes);
                    $lesson->forceFill([
                        'video_status' => 'PROCESSING',
                        'video_error' => null,
                        'video_s3_key' => $key,
                        'video_url' => null,
                        'hls_playlist_url' => null,
                    ])->save();
                    try {
                        $result = $pipeline->process($lesson->id, $key);
                        $pipeline->finish($lesson->id, $key, $result);
                        $this->bump('видео уроков');
                    } catch (\Throwable $e) {
                        $pipeline->fail($lesson->id, $key, $e->getMessage());
                    }
                }
            }
        }

        // Готовый сертификат для демо-студента (по завершённому на 100% курсу «HTML и CSS с нуля»).
        $webCourse = $this->courses['web'] ?? null;
        $mariaUser = $this->users['student@skillup.ru'] ?? null;
        if ($webCourse !== null && $mariaUser !== null && ! Certificate::query()->where('user_id', $mariaUser->id)->where('course_id', $webCourse['id'])->exists()) {
            try {
                $certCode = CertificatePdf::newCode();
                $certKey = "certs/{$certCode}.pdf";
                $issuedAt = now('UTC');
                $pdfBytes = app(CertificatePdf::class)->render($mariaUser->full_name, $webCourse['title'], $certCode, $issuedAt);
                FileStorage::disk()->put($certKey, $pdfBytes);
                (new Certificate)->forceFill([
                    'user_id' => $mariaUser->id,
                    'course_id' => $webCourse['id'],
                    'certificate_code' => $certCode,
                    'issued_at' => $issuedAt,
                    'pdf_s3_url' => FileStorage::url($certKey),
                    'student_name' => $mariaUser->full_name,
                    'course_title' => $webCourse['title'],
                ])->save();
                $this->bump('сертификатов');
            } catch (\Throwable $e) {
                // Не блокируем основной сидинг при отсутствии шрифтов/расширений PDF.
            }
        }

        // Журнал безопасности.
        if ($admin !== null && AuditLog::query()->count() < 5) {
            $rows = ['Вход: Администратор, 2FA пройдена', 'Курс «HTML и CSS с нуля» опубликован', 'Курс «SQL и базы данных» опубликован', 'Выдан сертификат: «HTML и CSS с нуля»', 'Роль изменена: Александр Громов → Преподаватель'];
            foreach ($rows as $i => $action) {
                (new AuditLog)->forceFill(['user_id' => $admin->id, 'actor' => $admin->full_name, 'action' => $action, 'created_at' => now('UTC')->subMinutes($i * 90)])->save();
            }
            $this->bump('записей журнала', count($rows));
        }

        \App\Support\PublicCatalogCache::forgetAll();

        if ($this->command !== null) {
            $this->command->info('Контент добавлен: '.json_encode($this->report, JSON_UNESCAPED_UNICODE));
        }
    }

    private function user(string $email, string $name, string $role, string $hash): User
    {
        $user = User::query()->where('email', $email)->first();
        if ($user === null) {
            $user = (new User)->forceFill(['email' => $email, 'password_hash' => $hash, 'full_name' => $name, 'role' => $role]);
            $user->save();
            $user->refresh();
        }

        return $user;
    }

    private function courseInfo(Course $course): array
    {
        $lessons = [];
        foreach (Module::query()->where('course_id', $course->id)->orderBy('order_num')->get() as $module) {
            foreach (Lesson::query()->where('module_id', $module->id)->orderBy('order_num')->get() as $l) {
                $lessons[] = ['id' => $l->id, 'title' => $l->title];
            }
        }

        return ['id' => $course->id, 'title' => $course->title, 'lessons' => $lessons];
    }

    /** Вопрос из краткой записи данных: c — один ответ, x — несколько, m — соответствие, o — открытый. */
    private function question(array $q): array
    {
        if ($q['t'] === 'c' || $q['t'] === 'x') {
            $correct = is_array($q['a']) ? $q['a'] : [$q['a']];
            $options = [];
            foreach ($q['o'] ?? [] as $i => $text) {
                $options[] = ['id' => 'abcdefgh'[$i], 'text' => $text, 'isCorrect' => in_array($text, $correct, true)];
            }

            return ['type' => $q['t'] === 'c' ? 'SINGLE_CHOICE' : 'MULTIPLE_CHOICE', 'prompt' => $q['q'], 'points' => 1, 'payload' => ['options' => $options]];
        }
        if ($q['t'] === 'm') {
            $pairs = [];
            foreach ($q['m'] ?? [] as $i => [$l, $r]) {
                $pairs[] = ['leftId' => 'l'.($i + 1), 'leftText' => $l, 'rightId' => 'r'.($i + 1), 'rightText' => $r];
            }

            return ['type' => 'MATCHING', 'prompt' => $q['q'], 'points' => 1, 'payload' => ['matchingPairs' => $pairs]];
        }

        return ['type' => 'OPEN_ANSWER', 'prompt' => $q['q'], 'points' => 1, 'payload' => ['correctAnswers' => $q['a'], 'caseSensitive' => false]];
    }

    private function bump(string $key, int $n = 1): void
    {
        $this->report[$key] = ($this->report[$key] ?? 0) + $n;
    }

    /** @return string[] */
    private function extractKeywords(string $text): array
    {
        $stop = [
            'для', 'или', 'при', 'как', 'что', 'это', 'без', 'под', 'над', 'через',
            'напишите', 'создайте', 'реализуйте', 'добавьте', 'настройте', 'проверьте',
            'сделайте', 'опишите', 'подготовьте', 'используйте', 'задание', 'практика',
        ];
        $clean = mb_strtolower((string) preg_replace('/[^\p{L}\p{N}_-]+/u', ' ', $text), 'UTF-8');
        $words = preg_split('/\s+/u', trim($clean)) ?: [];
        $out = [];
        foreach ($words as $w) {
            if (mb_strlen($w, 'UTF-8') < 4 || in_array($w, $stop, true)) {
                continue;
            }
            $out[] = $w;
            if (count($out) >= 5) {
                break;
            }
        }

        return array_values(array_unique($out));
    }
}
