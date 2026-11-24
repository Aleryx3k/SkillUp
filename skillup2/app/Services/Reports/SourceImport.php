<?php

namespace App\Services\Reports;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Support\Carbon;

/**
 * Импорт исходных данных для отчётов (ПР №16): CSV или JSON с проверкой структуры и обязательных полей.
 * Набор `enrollments`: email;courseTitle;progress;completed;enrolledAt
 * (enrolledAt — ГГГГ-ММ-ДД или ДД.ММ.ГГГГ). Без commit — только проверка (dry-run), с commit — запись.
 */
final class SourceImport
{
    public const REQUIRED = ['email', 'courseTitle', 'progress', 'completed', 'enrolledAt'];

    private const DELIMITERS = [';', ',', "\t"];

    private const MAX_BYTES = 2097152;

    public function run(string $path, string $name, string $dataset, bool $commit): array
    {
        if ($dataset !== 'enrollments') {
            return $this->fail('Неизвестный набор данных: '.$dataset.'. Доступен: enrollments');
        }
        if (! is_file($path) || filesize($path) === 0) {
            return $this->fail('Файл пуст');
        }
        if (filesize($path) > self::MAX_BYTES) {
            return $this->fail('Файл больше 2 МБ');
        }

        $parsed = $this->parse((string) file_get_contents($path), strtolower((string) pathinfo($name, PATHINFO_EXTENSION)));
        if (isset($parsed['error'])) {
            return $this->fail((string) $parsed['error']);
        }

        $missing = array_values(array_diff(self::REQUIRED, $parsed['header']));
        if ($missing !== []) {
            return $this->fail('Нет обязательных полей: '.implode(', ', $missing).'. Ожидаются: '.implode(';', self::REQUIRED));
        }

        $errors = [];
        $accepted = [];
        $seen = [];

        foreach ($parsed['rows'] as $index => $row) {
            $line = $index + 2;
            $email = mb_strtolower(trim((string) ($row['email'] ?? '')));
            $title = trim((string) ($row['courseTitle'] ?? ''));
            $progressRaw = trim((string) ($row['progress'] ?? ''));
            $completedRaw = mb_strtolower(trim((string) ($row['completed'] ?? '')));
            $dateRaw = trim((string) ($row['enrolledAt'] ?? ''));

            if ($email === '' || strpos($email, '@') === false) {
                $errors[] = 'строка '.$line.': email не указан или неверен';
                continue;
            }
            if ($title === '') {
                $errors[] = 'строка '.$line.': не указан курс';
                continue;
            }
            $user = User::query()->where('email', $email)->first();
            if ($user === null) {
                $errors[] = 'строка '.$line.': пользователь '.$email.' не найден';
                continue;
            }
            $course = Course::query()->where('title', $title)->first();
            if ($course === null) {
                $errors[] = 'строка '.$line.': курс «'.$title.'» не найден';
                continue;
            }
            if (! is_numeric($progressRaw) || (int) $progressRaw < 0 || (int) $progressRaw > 100) {
                $errors[] = 'строка '.$line.': прогресс должен быть числом 0–100';
                continue;
            }
            if (! in_array($completedRaw, ['0', '1', 'true', 'false', 'да', 'нет'], true)) {
                $errors[] = 'строка '.$line.': completed — 0 или 1';
                continue;
            }
            $date = $this->date($dateRaw);
            if ($date === null) {
                $errors[] = 'строка '.$line.': дата enrolledAt в формате ГГГГ-ММ-ДД или ДД.ММ.ГГГГ';
                continue;
            }
            $key = $user->id.'|'.$course->id;
            if (isset($seen[$key])) {
                $errors[] = 'строка '.$line.': дубль записи '.$email.' → «'.$title.'»';
                continue;
            }
            $seen[$key] = true;

            $accepted[] = [
                'user_id' => (string) $user->id,
                'course_id' => (string) $course->id,
                'progress' => (int) $progressRaw,
                'completed' => in_array($completedRaw, ['1', 'true', 'да'], true),
                'enrolled_at' => $date,
            ];
        }

        $inserted = 0;
        $skipped = 0;
        if ($commit) {
            foreach ($accepted as $item) {
                $exists = Enrollment::query()
                    ->where('user_id', $item['user_id'])->where('course_id', $item['course_id'])->exists();
                if ($exists) {
                    $skipped++;
                    continue;
                }
                (new Enrollment)->forceFill([
                    'user_id' => $item['user_id'],
                    'course_id' => $item['course_id'],
                    'progress' => $item['progress'],
                    'completed' => $item['completed'],
                    'enrolled_at' => $item['enrolled_at'],
                ])->save();
                $inserted++;
            }
        }

        return [
            'ok' => true,
            'dataset' => $dataset,
            'rows' => count($parsed['rows']),
            'accepted' => count($accepted),
            'errorCount' => count($errors),
            'errors' => array_slice($errors, 0, 20),
            'committed' => $commit,
            'inserted' => $inserted,
            'skipped' => $skipped,
        ];
    }

    /** Разбор CSV (разделитель ; , или табуляция) либо JSON-массива объектов. */
    private function parse(string $text, string $extension): array
    {
        $text = ltrim($text, "\xEF\xBB\xBF");

        if ($extension === 'json') {
            $decoded = json_decode($text, true);
            if (! is_array($decoded)) {
                return ['error' => 'JSON не разобран'];
            }
            $rows = isset($decoded['rows']) && is_array($decoded['rows']) ? $decoded['rows'] : $decoded;
            $first = reset($rows);
            if ($rows === [] || ! is_array($first)) {
                return ['error' => 'В JSON ожидался массив объектов'];
            }

            return ['header' => array_keys($first), 'rows' => $rows];
        }

        $lines = preg_split('/\r\n|\r|\n/', trim($text));
        if (! is_array($lines) || count($lines) < 2) {
            return ['error' => 'Нужна строка заголовка и хотя бы одна запись'];
        }
        $delimiter = ';';
        foreach (self::DELIMITERS as $candidate) {
            if (substr_count((string) $lines[0], $candidate) >= count(self::REQUIRED) - 1) {
                $delimiter = $candidate;
                break;
            }
        }
        $header = array_map(function ($cell) {
            return trim((string) $cell);
        }, (array) str_getcsv((string) $lines[0], $delimiter));

        $rows = [];
        foreach (array_slice($lines, 1) as $line) {
            if (trim((string) $line) === '') {
                continue;
            }
            $values = array_pad((array) str_getcsv((string) $line, $delimiter), count($header), '');
            $rows[] = array_combine($header, array_slice($values, 0, count($header)));
        }

        return ['header' => $header, 'rows' => $rows];
    }

    private function date(string $value): ?Carbon
    {
        $timezone = (string) config('skillup.display_timezone');
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1) {
            return Carbon::createFromFormat('Y-m-d', $value, $timezone)->utc();
        }
        if (preg_match('/^\d{2}\.\d{2}\.\d{4}$/', $value) === 1) {
            return Carbon::createFromFormat('d.m.Y', $value, $timezone)->utc();
        }

        return null;
    }

    private function fail(string $message): array
    {
        return [
            'ok' => false,
            'message' => $message,
            'rows' => 0,
            'accepted' => 0,
            'errorCount' => 1,
            'errors' => [$message],
            'committed' => false,
            'inserted' => 0,
            'skipped' => 0,
        ];
    }
}
