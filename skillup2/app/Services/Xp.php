<?php

namespace App\Services;

use App\Support\Role;
use App\Support\Text;
use Collator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Рейтинг, XP, серия и достижения (перенос backend/src/services/xp.ts).
 * Веса XP: урок 10, набранный балл теста 4 (за каждый тест засчитывается лучшая попытка, пересдача XP не копит), задание практики 25 (по reward_xp), запись на событие 5.
 * Уровень: целая часть sqrt(XP / 40), не больше 5. Отличие от Node: расчёт идёт агрегатами (по несколько запросов
 * на всех студентов сразу), а не по четыре запроса на каждого студента.
 * «День» — календарная дата в часовом поясе отображения (skillup.display_timezone), как в Activity.
 */
final class Xp
{
    /**
     * @readonly
     */
    private Activity $activity;
    public const LESSON = 10;
    public const QUIZ_POINT = 4;
    private const EVENT = 5;
    private const MAX_LEVEL = 5;
    public const LEVELS = ['Новичок', 'Ученик', 'Практик', 'Мастер', 'Эксперт', 'Легенда'];

    public function __construct(Activity $activity)
    {
        $this->activity = $activity;
    }

    /** XP за результат теста: набранные баллы (процент переводится обратно в баллы) × вес балла.
     * @param float|int $percent */
    public static function quizPoints($percent, int $maxPoints): int
    {
        return (int) round($percent / 100 * $maxPoints) * self::QUIZ_POINT;
    }

    /**
     * Разбивка XP для набора пользователей: [id => {lessons, quizzes, lab, events, total, level, …}].
     *
     * @param  list<string>|null  $userIds  null — все студенты
     * @return array<string, array<string, mixed>>
     */
    public function breakdowns(?array $userIds = null, bool $all = false): array
    {
        // all: все студенты без фильтра по списку id (у MySQL не больше 65535 параметров в запросе).
        $only = fn ($q, string $col) => $all || $userIds === null ? $q : $q->whereIn($col, $userIds);

        $lessons = $only(DB::table('lesson_progress')->where('completed', true), 'user_id')->groupBy('user_id')->selectRaw('user_id, COUNT(*) AS n')->pluck('n', 'user_id');
        $events = $only(DB::table('event_rsvps'), 'user_id')->groupBy('user_id')->selectRaw('user_id, COUNT(*) AS n')->pluck('n', 'user_id');
        $lab = $only(DB::table('lab_completions')->join('lab_tasks', 'lab_tasks.id', '=', 'lab_completions.task_id'), 'lab_completions.user_id')
            ->groupBy('lab_completions.user_id')->selectRaw('lab_completions.user_id AS user_id, SUM(lab_tasks.reward_xp) AS xp')->pluck('xp', 'user_id');

        // score в базе — проценты; XP начисляется за набранные баллы, поэтому процент переводится обратно в баллы
        // (как в Node: round(score / 100 * maxPoints)). Арифметика с плавающей точкой — та же, что в JS.
        $maxPoints = DB::table('questions')->groupBy('quiz_id')->selectRaw('quiz_id, SUM(points) AS p');
        // Лучшая попытка на каждый (студент, тест): пересдача XP не копит, а повышает его, только если результат лучше.
        $best = $only(DB::table('quiz_submissions'), 'student_id')->groupBy('student_id', 'quiz_id')->selectRaw('student_id, quiz_id, MAX(score) AS score');
        $submissions = DB::query()->fromSub($best, 'b')->joinSub($maxPoints, 'mp', 'mp.quiz_id', '=', 'b.quiz_id')
            ->get(['b.student_id AS uid', 'b.score AS score', 'mp.p AS p']);
        $quizXp = [];
        foreach ($submissions as $s) {
            $quizXp[$s->uid] = ($quizXp[$s->uid] ?? 0) + self::quizPoints($s->score, (int) $s->p);
        }

        $ids = $userIds ?? DB::table('users')->where('role', Role::STUDENT)->pluck('id')->all();
        $out = [];
        foreach ($ids as $id) {
            $parts = [
                'lessons' => (int) ($lessons[$id] ?? 0) * self::LESSON,
                'quizzes' => (int) ($quizXp[$id] ?? 0),
                'lab' => (int) ($lab[$id] ?? 0),
                'events' => (int) ($events[$id] ?? 0) * self::EVENT,
            ];
            $total = array_sum($parts);
            $level = min(self::MAX_LEVEL, (int) floor(sqrt(max($total, 0) / 40)));
            $next = 40 * ($level + 1) * ($level + 1);
            $out[$id] = $parts + [
                'total' => $total,
                'level' => $level,
                'levelName' => self::LEVELS[$level],
                'nextLevelXp' => $next,
                'toNextLevel' => max(0, $next - $total),
            ];
        }

        return $out;
    }

    public function breakdownOf(string $userId): array
    {
        return $this->breakdowns([$userId])[$userId];
    }

    /** Отмечает сегодняшний день (идемпотентно) и возвращает длину серии. */
    public function markToday(string $userId): int
    {
        $this->activity->markToday($userId);

        return $this->streakOf($userId);
    }

    /** Длина текущей серии. Если сегодня активности ещё не было, серия считается до вчера. */
    public function streakOf(string $userId): int
    {
        return self::streakFromDays($this->activityDaysSet($userId));
    }

    /** Последние 7 дней, от старого к сегодняшнему: был ли студент активен. @return list<bool> */
    public function weekOf(string $userId): array
    {
        $since = Carbon::createFromFormat('Y-m-d', Activity::today(), 'UTC')->subDays(6)->format('Y-m-d');
        $days = array_flip(
            DB::table('activity_days')
                ->where('user_id', $userId)
                ->where('day', '>=', $since)
                ->pluck('day')
                ->map(fn ($d) => substr((string) $d, 0, 10))
                ->all()
        );

        return self::weekFromDays($days);
    }

    /** Достижения вычисляются на лету из фактических данных. */
    public function achievementsOf(string $userId): array
    {
        $lessons = DB::table('lesson_progress')->where('user_id', $userId)->where('completed', true)->count();
        $events = DB::table('event_rsvps')->where('user_id', $userId)->count();
        $streak = $this->streakOf($userId);

        return $this->achievementsFromData($userId, $lessons, $events, $streak);
    }

    /** @return array<string, int> */
    private function activityDaysSet(string $userId): array
    {
        return array_flip(
            DB::table('activity_days')
                ->where('user_id', $userId)
                ->orderByDesc('day')
                ->limit(400)
                ->pluck('day')
                ->map(fn ($d) => substr((string) $d, 0, 10))
                ->all()
        );
    }

    /** @param array<string, int> $days */
    private static function streakFromDays(array $days): int
    {
        $cursor = Carbon::createFromFormat('Y-m-d', Activity::today(), 'UTC');
        if (! isset($days[$cursor->format('Y-m-d')])) {
            $cursor->subDay();
        }
        $streak = 0;
        while (isset($days[$cursor->format('Y-m-d')])) {
            $streak++;
            $cursor->subDay();
        }

        return $streak;
    }

    /**
     * @param  array<string, int>  $days
     * @return list<bool>
     */
    private static function weekFromDays(array $days): array
    {
        $today = Carbon::createFromFormat('Y-m-d', Activity::today(), 'UTC');
        $out = [];
        for ($i = 6; $i >= 0; $i--) {
            $out[] = isset($days[$today->copy()->subDays($i)->format('Y-m-d')]);
        }

        return $out;
    }

    private function achievementsFromData(string $userId, int $lessons, int $events, int $streak): array
    {
        $lab = DB::table('lab_completions')->where('user_id', $userId)->count();
        $perfect = DB::table('quiz_submissions')->where('student_id', $userId)->where('passed', true)->where('score', '>=', 100)->exists();
        $graduate = DB::table('enrollments')->where('user_id', $userId)->where('completed', true)->exists();
        $totalLab = DB::table('lab_tasks')->count();

        return [
            ['code' => 'first_lesson', 'title' => 'Первый урок', 'description' => 'Пройден 1 урок', 'unlocked' => $lessons >= 1],
            ['code' => 'perfect_test', 'title' => 'Отличник', 'description' => 'Тест сдан на все баллы', 'unlocked' => $perfect],
            ['code' => 'practitioner', 'title' => 'Практик', 'description' => '2 задания практики', 'unlocked' => $lab >= 2],
            ['code' => 'lab_master', 'title' => 'Мастер практики', 'description' => 'Все задания практики', 'unlocked' => $totalLab > 0 && $lab >= $totalLab],
            ['code' => 'graduate', 'title' => 'Выпускник', 'description' => 'Завершён курс', 'unlocked' => $graduate],
            ['code' => 'on_streak', 'title' => 'На связи', 'description' => 'Серия 3 дня', 'unlocked' => $streak >= 3],
            ['code' => 'activist', 'title' => 'Активист', 'description' => 'Запись на событие', 'unlocked' => $events >= 1],
        ];
    }

    /**
     * Таблица лидеров: все студенты по XP, при равенстве — по имени (русская сортировка), место = позиция в списке.
     *
     * @return array{rows: list<array<string, mixed>>, myRank: int}
     */
    public function leaderboard(string $viewerId): array
    {
        $rows = $this->rankedRows();
        $myRank = 0;
        foreach ($rows as &$row) {
            $row['isMe'] = $row['userId'] === $viewerId;
            $myRank = $row['isMe'] ? $row['rank'] : $myRank;
        }
        unset($row);

        return ['rows' => $rows, 'myRank' => $myRank];
    }

    /**
     * Все студенты по XP с местами (без признака isMe). Тяжёлый расчёт: результат кэшируется на
     * skillup.rating_cache_ttl секунд (0 — без кэша), чтобы частые запросы не пересчитывали рейтинг всех студентов.
     *
     * @return list<array<string, mixed>>
     */
    /** Студент без ника в общей таблице: имя и инициал фамилии («Мария С.»), полное ФИО другим не показывается. */
    public static function publicName(string $fullName): string
    {
        $parts = preg_split('/\s+/u', Text::trim($fullName), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        if (count($parts) < 2) {
            return $parts[0] ?? 'Студент';
        }

        return $parts[0].' '.mb_strtoupper(mb_substr($parts[1], 0, 1)).'.';
    }

    private function rankedRows(): array
    {
        $ttl = (int) config('skillup.rating_cache_ttl');
        $compute = function (): array {
            $students = DB::table('users')->where('role', Role::STUDENT)->get(['id', 'nick', 'full_name']);
            $xp = $this->breakdowns($students->pluck('id')->all() ?: [''], true);

            $rows = $students->map(function ($s) use ($xp) {
                $nick = $s->nick === null ? '' : Text::trim($s->nick);

                return ['userId' => $s->id, 'name' => $nick !== '' ? $nick : self::publicName($s->full_name), 'xp' => $xp[$s->id]['total'], 'levelName' => $xp[$s->id]['levelName'], 'rank' => 0];
            })->all();

            $collator = class_exists(Collator::class) ? new Collator('ru') : null;
            usort($rows, fn ($a, $b) => $b['xp'] <=> $a['xp']
                ?: ($collator ? $collator->compare($a['name'], $b['name']) : strcmp(mb_strtolower($a['name']), mb_strtolower($b['name'])))
                ?: strcmp($a['userId'], $b['userId']));
            foreach ($rows as $i => &$row) {
                $row['rank'] = $i + 1;
            }
            unset($row);

            return $rows;
        };

        return $ttl > 0 ? Cache::remember('rating:rows', $ttl, $compute) : $compute();
    }

    /** Сводка рейтинга пользователя: XP, серия, неделя, достижения, место, топ-3, прогресс до уровня. */
    public function summary(string $userId): array
    {
        $xp = $this->breakdownOf($userId);
        ['rows' => $rows, 'myRank' => $myRank] = $this->leaderboard($userId);
        $days = $this->activityDaysSet($userId);
        $streak = self::streakFromDays($days);
        $lessons = intdiv((int) $xp['lessons'], self::LESSON);
        $events = intdiv((int) $xp['events'], self::EVENT);

        return [
            'xp' => $xp,
            'streak' => $streak,
            'week' => self::weekFromDays($days),
            'achievements' => $this->achievementsFromData($userId, $lessons, $events, $streak),
            'myRank' => $myRank,
            'totalStudents' => count($rows),
            'top' => array_slice($rows, 0, 3),
            'levelProgressPercent' => $xp['nextLevelXp'] ? min(100, (int) round($xp['total'] / $xp['nextLevelXp'] * 100)) : 0,
        ];
    }
}
