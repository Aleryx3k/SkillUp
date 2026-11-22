<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Models\CourseApplication;
use App\Models\Review;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use App\Services\Audit;
use App\Support\Text;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Работа администратора с публичной частью (ТЗ FR-29, FR-30, FR-32): заявки на курс, модерация отзывов, ответы в
 * техподдержке. Маршруты — в группе admin (jwt + роль ADMIN). Действия пишутся в журнал.
 */
class AdminPublicController extends Controller
{
    /**
     * @readonly
     */
    private Audit $audit;
    private const LIMIT = 200;

    public function __construct(Audit $audit)
    {
        $this->audit = $audit;
    }

    // ------------------------------------------------------------------ заявки

    public function applications(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $rows = CourseApplication::query()->with('course:id,title')
            ->when(in_array($status, ['NEW', 'DONE'], true), fn ($q) => $q->where('status', $status))
            ->orderByDesc('created_at')->orderByDesc('id')->limit(self::LIMIT)->get();

        return response()->json($rows->map(fn (CourseApplication $a) => [
            'id' => $a->id, 'name' => $a->name, 'email' => $a->email, 'phone' => $a->phone, 'message' => $a->message,
            'status' => $a->status, 'course' => $a->course === null ? null : ['id' => $a->course->id, 'title' => $a->course->title],
            'createdAt' => ApiDate::format($a->created_at),
        ])->all());
    }

    public function setApplicationStatus(Request $request, string $id): JsonResponse
    {
        $status = $request->input('status');
        if (! in_array($status, ['NEW', 'DONE'], true)) {
            return response()->json(['error' => 'Статус — NEW или DONE'], 400);
        }
        $app = CourseApplication::query()->find($id);
        if ($app === null) {
            return response()->json(['error' => 'Заявка не найдена'], 404);
        }
        $app->forceFill(['status' => $status])->save();
        $this->log($request, "Заявка на курс от {$app->name}: статус {$status}");

        return response()->json(['ok' => true, 'status' => $status]);
    }

    // ------------------------------------------------------------------ отзывы

    public function reviews(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $rows = Review::query()->with(['user:id,full_name,email', 'course:id,title'])
            ->when(in_array($status, ['PENDING', 'APPROVED', 'HIDDEN'], true), fn ($q) => $q->where('status', $status))
            ->orderByDesc('created_at')->orderByDesc('id')->limit(self::LIMIT)->get();

        return response()->json($rows->map(fn (Review $r) => [
            'id' => $r->id, 'rating' => $r->rating, 'text' => $r->body, 'status' => $r->status,
            'author' => $r->user === null ? null : ['fullName' => $r->user->full_name, 'email' => $r->user->email],
            'course' => $r->course === null ? null : ['id' => $r->course->id, 'title' => $r->course->title],
            'createdAt' => ApiDate::format($r->created_at),
        ])->all());
    }

    public function setReviewStatus(Request $request, string $id): JsonResponse
    {
        $status = $request->input('status');
        if (! in_array($status, ['PENDING', 'APPROVED', 'HIDDEN'], true)) {
            return response()->json(['error' => 'Статус — PENDING, APPROVED или HIDDEN'], 400);
        }
        $review = Review::query()->find($id);
        if ($review === null) {
            return response()->json(['error' => 'Отзыв не найден'], 404);
        }
        $review->forceFill(['status' => $status])->save();
        $this->log($request, "Отзыв: статус {$status}");

        return response()->json(['ok' => true, 'status' => $status]);
    }

    public function deleteReview(Request $request, string $id): JsonResponse
    {
        $review = Review::query()->find($id);
        if ($review === null) {
            return response()->json(['error' => 'Отзыв не найден'], 404);
        }
        $review->delete();
        $this->log($request, 'Отзыв удалён');

        return response()->json(['ok' => true]);
    }

    // ------------------------------------------------------------------ техподдержка

    public function tickets(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $rows = SupportTicket::query()
            ->select('support_tickets.*')
            ->addSelect([
                'first_message_body' => SupportMessage::query()
                    ->select('body')
                    ->whereColumn('ticket_id', 'support_tickets.id')
                    ->orderBy('created_at')
                    ->orderBy('id')
                    ->limit(1),
            ])
            ->withCount('messages')
            ->when(in_array($status, ['OPEN', 'CLOSED'], true), fn ($q) => $q->where('status', $status))
            ->orderByDesc('updated_at')->orderByDesc('id')->limit(self::LIMIT)->get();

        return response()->json($rows->map(fn (SupportTicket $t) => [
            'id' => $t->id, 'status' => $t->status, 'name' => $t->name, 'email' => $t->email, 'messagesCount' => (int) $t->messages_count,
            'preview' => mb_substr((string) ($t->first_message_body ?? ''), 0, 120),
            'updatedAt' => ApiDate::format($t->updated_at),
        ])->all());
    }

    public function ticket(string $id): JsonResponse
    {
        $ticket = SupportTicket::query()->find($id);

        return $ticket === null ? response()->json(['error' => 'Обращение не найдено'], 404) : response()->json(PublicController::presentTicket($ticket, true));
    }

    public function reply(Request $request, string $id): JsonResponse
    {
        $ticket = SupportTicket::query()->find($id);
        if ($ticket === null) {
            return response()->json(['error' => 'Обращение не найдено'], 404);
        }
        $text = $request->input('text');
        if (! is_string($text) || Text::trim($text) === '' || mb_strlen($text) > PublicController::MAX_TICKET_TEXT) {
            return response()->json(['error' => 'Ответ — от 1 до '.PublicController::MAX_TICKET_TEXT.' символов'], 400);
        }
        if (! Text::valid($text)) {
            return response()->json(['error' => 'Текст содержит недопустимые символы'], 400);
        }
        (new SupportMessage)->forceFill(['ticket_id' => $ticket->id, 'author' => 'STAFF', 'body' => Text::trim($text)])->save();
        $ticket->forceFill(['updated_at' => now()])->save();
        $this->log($request, "Ответ в поддержке ({$ticket->name})");

        return response()->json(PublicController::presentTicket($ticket->refresh(), true));
    }

    public function setTicketStatus(Request $request, string $id): JsonResponse
    {
        $status = $request->input('status');
        if (! in_array($status, ['OPEN', 'CLOSED'], true)) {
            return response()->json(['error' => 'Статус — OPEN или CLOSED'], 400);
        }
        $ticket = SupportTicket::query()->find($id);
        if ($ticket === null) {
            return response()->json(['error' => 'Обращение не найдено'], 404);
        }
        $ticket->forceFill(['status' => $status, 'updated_at' => now()])->save();
        $this->log($request, "Обращение ({$ticket->name}): статус {$status}");

        return response()->json(['ok' => true, 'status' => $status]);
    }

    private function log(Request $request, string $action): void
    {
        $user = $request->user();
        $this->audit->log($user->id, $user->full_name ?: 'Администратор', $action);
    }
}
