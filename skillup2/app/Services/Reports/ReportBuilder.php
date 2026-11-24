<?php

namespace App\Services\Reports;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Данные отчётов (ПР №16): строки, агрегаты и итоги за период.
 * Каждый отчёт — своя форма и свои аналитические показатели; реквизиты берутся из ReportCatalog.
 */
final class ReportBuilder
{
    public function build(string $code, Carbon $from, Carbon $to, ?string $reasonCode = null): array
    {
        // В базе время хранится в UTC, поэтому выборки идут по UTC-границам периода,
        // а в реквизитах и подписях даты показываются в часовом поясе отображения.
        $fromUtc = $from->copy()->utc();
        $toUtc = $to->copy()->utc();

        if ($code === 'enrollments') {
            $data = $this->enrollments($fromUtc, $toUtc);
        } elseif ($code === 'progress') {
            $data = $this->progress($fromUtc, $toUtc);
        } else {
            $data = $this->events($fromUtc, $toUtc, $reasonCode);
        }

        $definition = ReportCatalog::REPORTS[$code];

        return [
            'code' => $code,
            'title' => $definition['title'],
            'type' => $definition['type'],
            'purpose' => $definition['purpose'],
            'columns' => $definition['columns'],
            'requisites' => ReportCatalog::requisites($code, $from, $to, $reasonCode),
            'period' => [
                'from' => $from->copy()->utc()->format('Y-m-d\TH:i:s.000\Z'),
                'to' => $to->copy()->utc()->format('Y-m-d\TH:i:s.000\Z'),
                'slug' => ReportCatalog::periodSlug($from, $to),
            ],
            'rows' => $data['rows'],
            'totals' => $data['totals'],
        ];
    }

    /** Информационный отчёт: записи на курсы за период. */
    private function enrollments(Carbon $from, Carbon $to): array
    {
        $rows = DB::table('enrollments')
            ->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->join('users', 'users.id', '=', 'enrollments.user_id')
            ->whereBetween('enrollments.enrolled_at', [$from, $to])
            ->orderBy('enrollments.enrolled_at')
            ->orderBy('users.full_name')
            ->limit((int) config('reports.max_rows', 5000))
            ->get([
                'enrollments.course_id', 'courses.title as course', 'users.full_name as student',
                'users.email', 'enrollments.progress', 'enrollments.completed', 'enrollments.enrolled_at',
            ]);

        $directions = $this->directionsByCourse();
        $timezone = (string) config('skillup.display_timezone');
        $out = [];
        $sum = 0;
        $done = 0;

        foreach ($rows as $index => $row) {
            $sum += (int) $row->progress;
            if ((bool) $row->completed) {
                $done++;
            }
            $out[] = [
                'index' => $index + 1,
                'course' => (string) $row->course,
                'direction' => $directions[(string) $row->course_id] ?? '—',
                'student' => (string) $row->student,
                'email' => (string) $row->email,
                'progress' => (int) $row->progress,
                'status' => (bool) $row->completed ? 'Завершён' : 'В процессе',
                'enrolledAt' => Carbon::parse((string) $row->enrolled_at, 'UTC')->setTimezone($timezone)->format('d.m.Y'),
            ];
        }

        $count = count($out);

        return ['rows' => $out, 'totals' => [
            'Записей за период' => (string) $count,
            'Завершено' => (string) $done,
            'Средний прогресс' => ($count > 0 ? (int) round($sum / $count) : 0).' %',
        ]];
    }

    /** Дифференциальный отчёт: сравнение с предыдущим периодом такой же длины. */
    private function progress(Carbon $from, Carbon $to): array
    {
        $days = max(1, (int) $from->diffInDays($to) + 1);
        $previousFrom = $from->copy()->subDays($days);
        $previousTo = $from->copy()->subSecond();

        $current = $this->periodStats($from, $to);
        $previous = $this->periodStats($previousFrom, $previousTo);
        $scores = $this->quizAverages($from, $to);

        $out = [];
        $index = 0;
        $sumCurrent = 0;
        $sumPrevious = 0;
        foreach (DB::table('courses')->orderBy('title')->get(['id', 'title']) as $course) {
            $id = (string) $course->id;
            $cur = $current[$id] ?? ['count' => 0, 'progress' => 0, 'completed' => 0];
            $prev = $previous[$id] ?? ['count' => 0];
            if ($cur['count'] === 0 && $prev['count'] === 0 && ! isset($scores[$id])) {
                continue;
            }
            $index++;
            $sumCurrent += $cur['count'];
            $sumPrevious += $prev['count'];
            $delta = $cur['count'] - $prev['count'];
            $out[] = [
                'index' => $index,
                'course' => (string) $course->title,
                'current' => $cur['count'],
                'previous' => $prev['count'],
                'delta' => ($delta >= 0 ? '+' : '').$delta,
                'avgProgress' => $cur['count'] > 0 ? (int) round($cur['progress'] / $cur['count']) : 0,
                'completion' => $cur['count'] > 0 ? (int) round($cur['completed'] / $cur['count'] * 100) : 0,
                'avgScore' => $scores[$id] ?? 0,
            ];
        }

        $total = $sumCurrent - $sumPrevious;

        return ['rows' => $out, 'totals' => [
            'Курсов с движением' => (string) count($out),
            'Записей в периоде' => (string) $sumCurrent,
            'Записей в предыдущем' => (string) $sumPrevious,
            'Прирост' => ($total >= 0 ? '+' : '').$total,
        ]];
    }

    /** Событийный отчёт: журнал действий за период с кодом причины представления. */
    private function events(Carbon $from, Carbon $to, ?string $reasonCode): array
    {
        $code = $reasonCode !== null && isset(config('reports.reasons')[$reasonCode])
            ? $reasonCode
            : (string) config('reports.default_reason');
        $timezone = (string) config('skillup.display_timezone');

        $rows = DB::table('audit_logs')
            ->whereBetween('created_at', [$from, $to])
            ->orderBy('created_at')
            ->limit((int) config('reports.max_rows', 5000))
            ->get(['created_at', 'actor', 'action']);

        $out = [];
        foreach ($rows as $index => $row) {
            $out[] = [
                'index' => $index + 1,
                'happenedAt' => Carbon::parse((string) $row->created_at, 'UTC')->setTimezone($timezone)->format('d.m.Y H:i:s'),
                'actor' => (string) $row->actor,
                'action' => (string) $row->action,
                'reason' => $code,
            ];
        }

        $actors = DB::table('audit_logs')->whereBetween('created_at', [$from, $to])->distinct()->count('actor');

        return ['rows' => $out, 'totals' => [
            'Событий за период' => (string) count($out),
            'Участников' => (string) $actors,
        ]];
    }

    /** Кол-во записей, сумма прогресса и число завершений по курсам за период. */
    private function periodStats(Carbon $from, Carbon $to): array
    {
        $rows = DB::table('enrollments')
            ->whereBetween('enrolled_at', [$from, $to])
            ->selectRaw('course_id, COUNT(*) AS n, COALESCE(SUM(progress), 0) AS p, COALESCE(SUM(completed), 0) AS c')
            ->groupBy('course_id')
            ->get();

        $map = [];
        foreach ($rows as $row) {
            $map[(string) $row->course_id] = [
                'count' => (int) $row->n,
                'progress' => (int) $row->p,
                'completed' => (int) $row->c,
            ];
        }

        return $map;
    }

    /** Средний балл тестов по курсам за период. */
    private function quizAverages(Carbon $from, Carbon $to): array
    {
        $rows = DB::table('quiz_submissions')
            ->join('quizzes', 'quizzes.id', '=', 'quiz_submissions.quiz_id')
            ->join('lessons', 'lessons.id', '=', 'quizzes.lesson_id')
            ->join('modules', 'modules.id', '=', 'lessons.module_id')
            ->whereBetween('quiz_submissions.submitted_at', [$from, $to])
            ->selectRaw('modules.course_id AS course_id, COUNT(*) AS n, COALESCE(SUM(quiz_submissions.score), 0) AS s')
            ->groupBy('modules.course_id')
            ->get();

        $map = [];
        foreach ($rows as $row) {
            $map[(string) $row->course_id] = (int) $row->n > 0
                ? (int) round(((int) $row->s) / ((int) $row->n))
                : 0;
        }

        return $map;
    }

    /** Направление курса: первая категория вида DIRECTION среди подкатегорий. */
    private function directionsByCourse(): array
    {
        $rows = DB::table('category_course')
            ->join('categories', 'categories.id', '=', 'category_course.category_id')
            ->where('categories.kind', 'DIRECTION')
            ->whereNotNull('categories.parent_id')
            ->orderBy('categories.order_num')
            ->get(['category_course.course_id', 'categories.name']);

        $map = [];
        foreach ($rows as $row) {
            if (! isset($map[(string) $row->course_id])) {
                $map[(string) $row->course_id] = (string) $row->name;
            }
        }

        return $map;
    }
}
