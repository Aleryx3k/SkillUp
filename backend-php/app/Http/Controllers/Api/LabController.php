<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiDate;
use App\Services\LabAnswers;
use App\Services\Xp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Практика (backend/src/routes/lab.ts): список заданий с отметками и отметка о выполнении. Повторная отметка
 * не создаёт строку и не начисляет XP; параллельные запросы не падают на уникальном индексе.
 * Решение проверяет сервер (LabAnswers): без верного `answer` задание не засчитывается.
 */
class LabController extends Controller
{
    /**
     * @readonly
     */
    private Xp $xp;
    /**
     * @readonly
     */
    private LabAnswers $answers;
    public function __construct(Xp $xp, LabAnswers $answers)
    {
        $this->xp = $xp;
        $this->answers = $answers;
    }

    public function tasks(Request $request): JsonResponse
    {
        $done = DB::table('lab_completions')->where('user_id', $request->user()->id)->pluck('completed_at', 'task_id');

        return response()->json(DB::table('lab_tasks')->orderBy('order_num')->orderBy('id')->get()->map(fn ($t) => [
            'code' => $t->code,
            'title' => $t->title,
            'hint' => $t->hint,
            'rewardXp' => (int) $t->reward_xp,
            'completed' => isset($done[$t->id]),
            'completedAt' => isset($done[$t->id]) ? ApiDate::format(Carbon::parse($done[$t->id], 'UTC')) : null,
        ])->all());
    }

    /** Промежуточная проверка ответа без отметки и XP: подсказка «верно / неверно» для страницы. */
    public function check(Request $request, string $code): JsonResponse
    {
        $task = DB::table('lab_tasks')->where('code', $code)->first();
        if ($task === null || ! hash_equals($task->code, $code)) {
            return response()->json(['error' => 'Задание не найдено'], 404);
        }

        return response()->json($this->answers->verify($code, $request->input('answer'), false));
    }

    public function complete(Request $request, string $code): JsonResponse
    {
        $userId = $request->user()->id;
        $task = DB::table('lab_tasks')->where('code', $code)->first();
        if ($task === null || ! hash_equals($task->code, $code)) {
            return response()->json(['error' => 'Задание не найдено'], 404);
        }
        if (! $this->answers->supports($code)) {
            return response()->json(['error' => 'Это задание пока нельзя засчитать'], 422);
        }
        $verdict = $this->answers->verify($code, $request->input('answer'));
        if (! $verdict['correct']) {
            return response()->json(['error' => 'Решение неверное', 'message' => $verdict['message']], 422);
        }

        // insertOrIgnore по уникальному (task_id, user_id): новая отметка — одна, XP не удваивается.
        $created = DB::table('lab_completions')->insertOrIgnore([
            'id' => (string) \App\Support\Uuid7::make(), 'task_id' => $task->id, 'user_id' => $userId, 'completed_at' => Carbon::now('UTC')->format('Y-m-d H:i:s.v'),
        ]) > 0;
        if ($created) {
            $this->xp->markToday($userId);
        }

        return response()->json(['ok' => true, 'alreadyDone' => ! $created, 'rewardXp' => $created ? (int) $task->reward_xp : 0, 'xp' => $this->xp->breakdownOf($userId)]);
    }
}
