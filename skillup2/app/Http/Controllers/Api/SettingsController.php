<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Audit;
use App\Services\Settings;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Системные параметры (ПР №16): настройка администратором.
 *  GET   /v1/admin/settings — список параметров с подписями и текущими значениями;
 *  PATCH /v1/admin/settings — сохранить набор { "settings": { "report.organization": "…" } }.
 * Значения сразу применяются к реквизитам отчётов (config('reports.*')).
 */
class SettingsController extends Controller
{
    private Audit $audit;

    public function __construct(Audit $audit)
    {
        $this->audit = $audit;
    }

    public function index(): JsonResponse
    {
        $items = [];
        foreach (Settings::DEFINITIONS as $key => $definition) {
            $items[] = [
                'key' => $key,
                'label' => $definition['label'],
                'value' => Settings::get($key, (string) config($definition['config'])),
                'max' => $definition['max'],
            ];
        }

        return response()->json(['settings' => $items]);
    }

    public function update(Request $request): JsonResponse
    {
        $payload = $request->input('settings');
        if (! is_array($payload) || $payload === []) {
            return response()->json(['error' => 'Ожидается объект settings с параметрами'], 400);
        }

        $errors = [];
        foreach ($payload as $key => $value) {
            if (! isset(Settings::DEFINITIONS[$key])) {
                $errors[] = 'Неизвестный параметр: '.$key;
                continue;
            }
            $max = (int) Settings::DEFINITIONS[$key]['max'];
            if ($value !== null && (! is_string($value) || mb_strlen($value) > $max || ! Text::valid($value))) {
                $errors[] = Settings::DEFINITIONS[$key]['label'].' — текст до '.$max.' символов';
            }
        }
        if ($errors !== []) {
            return response()->json(['error' => 'Проверьте значения', 'errors' => $errors], 400);
        }

        foreach ($payload as $key => $value) {
            $trimmed = $value === null ? '' : Text::trim((string) $value);
            Settings::set((string) $key, $trimmed === '' ? null : $trimmed);
        }
        Settings::apply();

        $user = $request->user();
        if ($user !== null) {
            $this->audit->log(
                (string) $user->id,
                (string) $user->full_name,
                'Изменены системные параметры: '.implode(', ', array_keys($payload))
            );
        }

        return $this->index();
    }
}
