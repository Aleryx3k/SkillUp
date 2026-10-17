<?php

namespace App\Http\Resources;

use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Services\FileLinks;
use App\Support\Camel;

/** Формы ответов по заданиям (backend/src/routes/assignments.ts). Ссылка на файл сдачи всегда подписывается. */
final class AssignmentPayload
{
    /** Сдача: {id, assignmentId, studentId, content, fileUrl, status, score, feedback, submittedAt, gradedAt}. */
    public static function submission(AssignmentSubmission $s): array
    {
        $data = Camel::keys($s->toArray());
        $data['fileUrl'] = FileLinks::sign($data['fileUrl'] ?? null);
        unset($data['assignment'], $data['student']); // связи, подгруженные для проверки прав, в ответ не входят

        return $data;
    }

    /** Задание с подгруженными связями (урок, сдачи со студентом) в форме Prisma. */
    public static function assignment(Assignment $a): array
    {
        $data = Camel::keys($a->toArray());
        if (isset($data['submissions'])) {
            $data['submissions'] = $a->submissions->map(fn (AssignmentSubmission $s) => self::submission($s) + (
                $s->relationLoaded('student') ? ['student' => Camel::keys($s->student->toArray())] : []
            ))->all();
        }

        return $data;
    }
}
