<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\Event;
use App\Models\EventRsvp;
use App\Services\Audit;
use App\Services\Xp;
use App\Support\Input;
use App\Support\Sql;
use App\Support\Text;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * События (backend/src/routes/events.ts). Отличия от Node: запись на последнее место атомарна (строка события
 * блокируется), одновременные записи не превышают вместимость и не падают на уникальном индексе; список строится
 * двумя запросами, а не тремя на каждое событие; неверные дата, тип полей и вместимость (мусор, отрицательная, дробная,
 * больше 100000) — 400, а не молчаливое «без ограничения» или усечение.
 * У события нет автора, поэтому создавать и удалять события может любой преподаватель или администратор, как в Node.
 */
class EventController extends Controller
{
    /**
     * @readonly
     */
    private Audit $audit;
    /**
     * @readonly
     */
    private Xp $xp;
    private const MAX_CAPACITY = 100000;

    public function __construct(Audit $audit, Xp $xp)
    {
        $this->audit = $audit;
        $this->xp = $xp;
    }

    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $events = Event::query()->withCount('rsvps')
            ->withExists(['rsvps as rsvped' => fn ($q) => $q->where('user_id', $userId)])
            ->orderBy('start_at')->orderBy('id')->limit(500)->get();

        return response()->json($events->map(fn (Event $e) => self::present($e, (int) $e->rsvps_count, (bool) $e->rsvped))->all());
    }

    public function store(Request $request): JsonResponse
    {
        $title = $request->json('title');
        $startAt = $request->json('startAt');
        if (! is_string($title) || Text::trim($title) === '' || ! Input::jsTruthy($startAt)) {
            return response()->json(['error' => 'Укажите название и дату события'], 400);
        }
        $title = Text::trim($title);
        $start = Input::isoDate($startAt);
        $kind = $request->json('kind');
        $kind = Input::jsTruthy($kind) ? $kind : 'лекция';
        $place = $request->json('place');
        $place = Input::jsTruthy($place) ? $place : 'Вебинар';
        // Вместимость: пусто, 0 и null — без ограничения; мусор, массивы и отрицательные значения — ошибка (в Node они молча
        // давали «без ограничения», и опечатка преподавателя превращалась в событие без лимита).
        $rawCapacity = $request->json('capacity');
        $capacity = Input::jsNumber($rawCapacity);
        $badCapacity = is_array($rawCapacity) || is_nan($capacity) || $capacity < 0;
        $capacity = $badCapacity ? 0 : $capacity;

        if (mb_strlen($title) > 255 || ! Text::valid($title)) {
            return response()->json(['error' => 'Название события — до 255 символов'], 400);
        }
        if ($start === null) {
            return response()->json(['error' => 'Некорректная дата события: нужен формат ISO 8601, например 2026-12-01T10:00:00Z'], 400);
        }
        if (! is_string($kind) || mb_strlen($kind) > 40 || ! is_string($place) || mb_strlen($place) > 60 || ! Text::valid($kind, $place)) {
            return response()->json(['error' => 'Вид события — до 40 символов, место — до 60'], 400);
        }
        if ($badCapacity || floor($capacity) != $capacity || $capacity > self::MAX_CAPACITY) {
            return response()->json(['error' => 'Вместимость — целое число не больше '.self::MAX_CAPACITY], 400);
        }

        $event = Event::query()->create(['title' => $title, 'kind' => $kind, 'start_at' => $start, 'place' => $place, 'capacity' => (int) $capacity]);
        $user = $request->user();
        $this->audit->log($user->id, $user->full_name ?: 'Пользователь', "Создано событие «{$event->title}»");

        return response()->json(self::present($event->refresh(), 0, false));
    }

    /** Запись и отмена одним маршрутом: повторный вызов отменяет запись. Запись даёт 5 XP (считается при чтении). */
    public function rsvp(Request $request, string $id): JsonResponse
    {
        $userId = $request->user()->id;
        $result = DB::transaction(function () use ($id, $userId) {
            // Блокировка события: проверка вместимости и запись не могут разойтись при параллельных запросах.
            $event = Event::query()->lockForUpdate()->find($id);
            if ($event === null) {
                return ['status' => 404];
            }
            $existing = EventRsvp::query()->where('event_id', $id)->where('user_id', $userId)->first();
            if ($existing !== null) {
                $existing->delete();

                return ['event' => $event, 'cancelled' => true];
            }
            if ($event->capacity > 0 && $event->seed_count + EventRsvp::query()->where('event_id', $id)->count() >= $event->capacity) {
                return ['status' => 409];
            }
            try {
                (new EventRsvp)->forceFill(['event_id' => $id, 'user_id' => $userId])->save();
            } catch (QueryException $exception) {
                if (! Sql::isUniqueViolation($exception)) {
                    throw $exception;
                }
                // недостижимо под блокировкой; на случай ручных правок базы
            }

            return ['event' => $event, 'cancelled' => false];
        });

        if (($result['status'] ?? null) === 404) {
            return response()->json(['error' => 'Событие не найдено'], 404);
        }
        if (($result['status'] ?? null) === 409) {
            return response()->json(['error' => 'Событие заполнено, свободных мест нет'], 409);
        }
        if (! $result['cancelled']) {
            $this->xp->markToday($userId);
        }

        $event = $result['event'];
        $count = EventRsvp::query()->where('event_id', $id)->count();
        $mine = EventRsvp::query()->where('event_id', $id)->where('user_id', $userId)->exists();

        return response()->json(self::present($event, $count, $mine) + ['cancelled' => $result['cancelled']]);
    }

    public function destroy(string $id): JsonResponse
    {
        $event = Event::query()->find($id);
        if ($event === null) {
            return response()->json(['error' => 'Событие не найдено'], 404);
        }
        $event->delete(); // записи удаляются каскадом базы

        return response()->json(['ok' => true]);
    }

    /** Представление события: заполненность считается как seedCount + число записей. */
    private static function present(Event $e, int $rsvps, bool $rsvped): array
    {
        $booked = $e->seed_count + $rsvps;

        return [
            'id' => $e->id,
            'title' => $e->title,
            'kind' => $e->kind,
            'startAt' => ApiDate::format($e->start_at),
            'place' => $e->place,
            'capacity' => $e->capacity,
            'booked' => $booked,
            'isFull' => $e->capacity > 0 && $booked >= $e->capacity,
            'fillPercent' => $e->capacity > 0 ? min(100, (int) round($booked / $e->capacity * 100)) : 0,
            'rsvped' => $rsvped,
        ];
    }
}
