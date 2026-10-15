import { createHmac } from "crypto";
import type { QuestionPayload, UserAnswerPayload } from "./quizEngine";

export type MatchingPair = NonNullable<QuestionPayload["matchingPairs"]>[number];

/** Метка для неопознанного id: не совпадает ни с одним id из данных. */
const INVALID_ID = "__invalid__";

/**
 * Вопросы на сопоставление нельзя отдавать клиенту «как есть»: пара хранится целиком
 * (leftId + rightId), а сами идентификаторы в данных предсказуемы (l1/r1, l2/r2…),
 * то есть выдают ответ. Поэтому наружу уходят:
 *  - непрозрачные id (HMAC от вопроса и исходного id): по ним пару не восстановить;
 *  - правые части в равномерно случайном порядке (Фишер — Йетс).
 * При сдаче теста id расшифровываются обратно функцией `resolveMatchingAnswers`.
 */
const secret = () => process.env.QUIZ_ID_SECRET || process.env.JWT_SECRET || "skillup-dev-quiz-secret";

export function opaqueId(questionId: string, side: "l" | "r", id: string): string {
  return side + createHmac("sha256", secret()).update(`${questionId}:${side}:${id}`).digest("hex").slice(0, 16);
}

/** Левые части остаются на своих местах, правые раскладываются равномерной перестановкой. */
export function publicMatchingPairs(questionId: string, pairs: MatchingPair[], random: () => number = Math.random): MatchingPair[] {
  const rights = pairs.map((p) => ({ rightId: opaqueId(questionId, "r", p.rightId), rightText: p.rightText }));
  for (let i = rights.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rights[i], rights[j]] = [rights[j], rights[i]];
  }
  return pairs.map((p, i) => ({
    leftId: opaqueId(questionId, "l", p.leftId),
    leftText: p.leftText,
    rightId: rights[i].rightId,
    rightText: rights[i].rightText,
  }));
}

/** Превращает непрозрачные id в ответах студента обратно в исходные, чтобы движок проверки их понял. */
export function resolveMatchingAnswers(
  questions: { id: string; type: string; payload: QuestionPayload }[],
  answers: Record<string, UserAnswerPayload>
): Record<string, UserAnswerPayload> {
  const out: Record<string, UserAnswerPayload> = { ...answers };
  for (const q of questions) {
    const given = answers[q.id];
    if (q.type !== "MATCHING" || !given || !Array.isArray(given.matchingAnswers)) continue;
    const left = new Map<string, string>();
    const right = new Map<string, string>();
    for (const p of q.payload.matchingPairs || []) {
      left.set(opaqueId(q.id, "l", p.leftId), p.leftId);
      right.set(opaqueId(q.id, "r", p.rightId), p.rightId);
    }
    out[q.id] = {
      ...given,
      // Неизвестный id НЕ принимаем «как есть»: исходные id предсказуемы (l1/r1…), и иначе
      // ответ можно было бы подобрать, не видя вопроса. Такой выбор просто считается неверным.
      matchingAnswers: given.matchingAnswers.map((m) => ({
        leftId: left.get(m?.leftId) ?? INVALID_ID,
        rightId: right.get(m?.rightId) ?? INVALID_ID,
      })),
    };
  }
  return out;
}
