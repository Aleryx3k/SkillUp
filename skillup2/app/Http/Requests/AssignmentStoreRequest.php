<?php

namespace App\Http\Requests;

use App\Http\Controllers\Api\CourseController;
use App\Models\Assignment;
use App\Models\Lesson;
use App\Support\Input;
use App\Support\Text;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Validator;

/** POST /v1/lessons/{id}/assignments — создание задания. */
class AssignmentStoreRequest extends FormRequest
{
    public const MAX_SCORE = 1000000;

    private ?Lesson $resolvedLesson = null;

    private string $cleanTitleValue = '';

    private ?string $cleanDescriptionValue = null;

    private int $parsedMaxScoreValue = 100;

    private ?Carbon $parsedDueDateValue = null;

    /** @var string[]|null */
    private ?array $parsedKeywordsValue = null;

    private int $parsedMinLengthValue = 20;

    public function authorize(): bool
    {
        $lesson = Lesson::query()->with('module.course')->find((string) $this->route('id'));
        if ($lesson === null) {
            abort(404, 'Урок не найден');
        }
        $this->resolvedLesson = $lesson;
        $module = $lesson->module;
        $course = $module === null ? null : $module->course;
        $user = $this->user();

        return $user !== null && $course !== null && $user->can('create', [Assignment::class, $course]);
    }

    public function rules(): array
    {
        return [];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $title = $this->input('title');
            if (! is_string($title) || Text::trim($title) === '') {
                $validator->errors()->add('title', 'Укажите название задания');

                return;
            }
            $title = Text::trim($title);
            if (mb_strlen($title) > 255) {
                $validator->errors()->add('title', 'Название задания — не длиннее 255 символов');

                return;
            }

            $description = $this->input('description');
            if (is_array($description)) {
                $validator->errors()->add('description', 'Описание должно быть текстом');

                return;
            }
            $description = Input::jsTruthy($description) ? (string) $description : null;
            if ($description !== null && mb_strlen($description) > CourseController::MAX_TEXT) {
                $validator->errors()->add('description', 'Описание слишком длинное');

                return;
            }
            if (! Text::valid($title, (string) $description)) {
                $validator->errors()->add('title', 'Текст содержит недопустимые символы');

                return;
            }

            $number = Input::jsNumber($this->input('maxScore'));
            $maxScore = is_nan($number) || $number <= 0 ? 100 : $number;
            if (floor($maxScore) != $maxScore || $maxScore > self::MAX_SCORE) {
                $validator->errors()->add('maxScore', 'Максимальный балл — целое число не больше '.self::MAX_SCORE);

                return;
            }

            $dueDate = $this->input('dueDate');
            if (Input::jsTruthy($dueDate)) {
                $dueDate = Input::isoDate($dueDate);
                if ($dueDate === null) {
                    $validator->errors()->add('dueDate', 'Некорректный срок сдачи: нужна дата в формате ISO 8601, например 2026-12-01T10:00:00Z');

                    return;
                }
            } else {
                $dueDate = null;
            }

            $rawKeywords = $this->input('autoCheckKeywords');
            $keywords = null;
            if (is_string($rawKeywords) && trim($rawKeywords) !== '') {
                $parts = array_filter(array_map('trim', explode(',', $rawKeywords)), fn ($v) => $v !== '');
                $keywords = $parts !== [] ? array_values(array_unique($parts)) : null;
            } elseif (is_array($rawKeywords)) {
                $parts = array_filter(array_map(fn ($v) => is_string($v) ? trim($v) : '', $rawKeywords), fn ($v) => $v !== '');
                $keywords = $parts !== [] ? array_values(array_unique($parts)) : null;
            }

            $rawMinLen = Input::jsNumber($this->input('autoCheckMinLength'));
            $minLen = is_nan($rawMinLen) || $rawMinLen <= 0 ? 20 : min(5000, (int) round($rawMinLen));

            $this->cleanTitleValue = $title;
            $this->cleanDescriptionValue = $description;
            $this->parsedMaxScoreValue = (int) $maxScore;
            $this->parsedDueDateValue = $dueDate;
            $this->parsedKeywordsValue = $keywords;
            $this->parsedMinLengthValue = $minLen;
        });
    }

    public function resolvedLesson(): Lesson
    {
        return $this->resolvedLesson;
    }

    public function cleanTitle(): string
    {
        return $this->cleanTitleValue;
    }

    public function cleanDescription(): ?string
    {
        return $this->cleanDescriptionValue;
    }

    public function parsedMaxScore(): int
    {
        return $this->parsedMaxScoreValue;
    }

    public function parsedDueDate(): ?Carbon
    {
        return $this->parsedDueDateValue;
    }

    /** @return string[]|null */
    public function parsedAutoCheckKeywords(): ?array
    {
        return $this->parsedKeywordsValue;
    }

    public function parsedAutoCheckMinLength(): int
    {
        return $this->parsedMinLengthValue;
    }
}
