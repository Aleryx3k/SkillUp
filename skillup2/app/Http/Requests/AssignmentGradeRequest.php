<?php

namespace App\Http\Requests;

use App\Http\Controllers\Api\CourseController;
use App\Models\AssignmentSubmission;
use App\Support\Input;
use App\Support\Text;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/** POST /v1/submissions/{id}/grade — выставление оценки за сдачу. */
class AssignmentGradeRequest extends FormRequest
{
    private ?AssignmentSubmission $resolvedSubmission = null;

    private ?string $cleanFeedbackValue = null;

    private int $parsedScoreValue = 0;

    public function authorize(): bool
    {
        $submission = AssignmentSubmission::query()->with('assignment.lesson.module.course')->find((string) $this->route('id'));
        if ($submission === null || $submission->assignment === null) {
            abort(404, 'Сдача не найдена');
        }
        $this->resolvedSubmission = $submission;
        $user = $this->user();

        return $user !== null && $user->can('grade', $submission->assignment);
    }

    public function rules(): array
    {
        return [];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $feedback = $this->input('feedback');
            if (is_array($feedback)) {
                $validator->errors()->add('feedback', 'Отзыв должен быть текстом');

                return;
            }
            $feedback = Input::jsTruthy($feedback) ? (string) $feedback : null;
            if ($feedback !== null && mb_strlen($feedback) > CourseController::MAX_TEXT) {
                $validator->errors()->add('feedback', 'Отзыв слишком длинный');

                return;
            }
            if ($feedback !== null && ! Text::valid($feedback)) {
                $validator->errors()->add('feedback', 'Текст содержит недопустимые символы');

                return;
            }

            $maxScore = $this->resolvedSubmission !== null && $this->resolvedSubmission->assignment !== null
                ? $this->resolvedSubmission->assignment->max_score
                : 100;
            $number = Input::jsNumber($this->input('score'));
            $this->parsedScoreValue = (int) round(max(0, min(is_nan($number) ? 0 : $number, $maxScore)));
            $this->cleanFeedbackValue = $feedback;
        });
    }

    public function submission(): AssignmentSubmission
    {
        return $this->resolvedSubmission;
    }

    public function cleanFeedback(): ?string
    {
        return $this->cleanFeedbackValue;
    }

    public function parsedScore(): int
    {
        return $this->parsedScoreValue;
    }
}
