<?php

namespace App\Http\Requests;

use App\Support\Input;
use App\Support\Text;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Validator;

/** POST /v1/webinars — создание вебинара с сохранением точных правил Node (ISO 8601, длина до 255). */
class WebinarStoreRequest extends FormRequest
{
    private ?Carbon $parsedStart = null;

    private ?Carbon $parsedEnd = null;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'courseId' => ['required', 'string'],
            'title' => ['required', 'string', 'max:255'],
            'startTime' => ['required', 'string'],
            'endTime' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'courseId.*' => 'Укажите курс и название вебинара (до 255 символов)',
            'title.*' => 'Укажите курс и название вебинара (до 255 символов)',
            'startTime.*' => 'Укажите дату начала и окончания в формате ISO 8601; окончание должно быть позже начала',
            'endTime.*' => 'Укажите дату начала и окончания в формате ISO 8601; окончание должно быть позже начала',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->any()) {
                return;
            }

            $title = (string) $this->input('title');
            if (Text::trim($title) === '' || ! Text::valid($title)) {
                $validator->errors()->add('title', 'Укажите курс и название вебинара (до 255 символов)');

                return;
            }

            $start = Input::isoDate($this->input('startTime'));
            $end = Input::isoDate($this->input('endTime'));
            if ($start === null || $end === null || $end->lessThanOrEqualTo($start)) {
                $validator->errors()->add('startTime', 'Укажите дату начала и окончания в формате ISO 8601; окончание должно быть позже начала');

                return;
            }

            $this->parsedStart = $start;
            $this->parsedEnd = $end;
        });
    }

    public function courseId(): string
    {
        return (string) $this->input('courseId');
    }

    public function cleanTitle(): string
    {
        return Text::trim((string) $this->input('title'));
    }

    public function startTime(): Carbon
    {
        return $this->parsedStart ?? Input::isoDate($this->input('startTime'));
    }

    public function endTime(): Carbon
    {
        return $this->parsedEnd ?? Input::isoDate($this->input('endTime'));
    }
}
