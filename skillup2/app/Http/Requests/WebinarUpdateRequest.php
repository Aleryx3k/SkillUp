<?php

namespace App\Http\Requests;

use App\Models\Webinar;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/** POST /v1/webinars/{id}/live — переключение эфира (строго булево значение isLive). */
class WebinarUpdateRequest extends FormRequest
{
    private ?Webinar $resolvedWebinar = null;

    public function authorize(): bool
    {
        $webinar = Webinar::query()->find((string) $this->route('id'));
        if ($webinar === null) {
            abort(404, 'Вебинар не найден');
        }
        $this->resolvedWebinar = $webinar;
        $user = $this->user();

        return $user !== null && $user->can('manage', $webinar);
    }

    public function rules(): array
    {
        return [];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! is_bool($this->input('isLive'))) {
                $validator->errors()->add('isLive', 'Поле isLive должно быть true или false');
            }
        });
    }

    public function webinar(): Webinar
    {
        return $this->resolvedWebinar;
    }

    public function isLive(): bool
    {
        return (bool) $this->input('isLive');
    }
}
