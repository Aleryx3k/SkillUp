<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Support\Camel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Уведомления (backend/src/routes/notifications.ts): только свои; «прочитать» всегда отвечает {ok: true}, как в Node. */
class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = Notification::query()->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')->orderByDesc('id')->limit(50)->get();

        return response()->json($items->map(fn (Notification $n) => Camel::keys($n->toArray()))->all());
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json(['count' => Notification::query()->where('user_id', $request->user()->id)->where('is_read', false)->count()]);
    }

    /** Чужое и несуществующее уведомление не меняется, ответ тот же (не раскрывает, существует ли оно). */
    public function read(Request $request, string $id): JsonResponse
    {
        Notification::query()->where('id', $id)->where('user_id', $request->user()->id)->update(['is_read' => true]);

        return response()->json(['ok' => true]);
    }

    public function readAll(Request $request): JsonResponse
    {
        Notification::query()->where('user_id', $request->user()->id)->where('is_read', false)->update(['is_read' => true]);

        return response()->json(['ok' => true]);
    }
}
