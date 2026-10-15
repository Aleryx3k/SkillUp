import React, { useState } from "react";

interface Question {
  id: string;
  type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "MATCHING" | "OPEN_ANSWER";
  prompt: string;
  payload: {
    options?: { id: string; text: string }[];
    matchingPairs?: { leftId: string; leftText: string; rightId: string; rightText: string }[];
  };
}

export const QuizRunner: React.FC<{
  questions: Question[];
  onSubmit: (answers: Record<string, unknown>) => void;
  /** Блокирует кнопку на время отправки, чтобы ответы не ушли дважды. */
  disabled?: boolean;
}> = ({ questions, onSubmit, disabled = false }) => {
  const [answers, setAnswers] = useState<Record<string, any>>({});

  const handleOptionSelect = (qId: string, optionId: string, isMultiple: boolean) => {
    const current = answers[qId]?.selectedOptionIds || [];
    let updated: string[];
    if (isMultiple) {
      updated = current.includes(optionId) ? current.filter((id: string) => id !== optionId) : [...current, optionId];
    } else {
      updated = [optionId];
    }
    setAnswers({ ...answers, [qId]: { questionId: qId, selectedOptionIds: updated } });
  };

  const handleTextChange = (qId: string, text: string) => {
    setAnswers({ ...answers, [qId]: { questionId: qId, textAnswer: text } });
  };

  const handleMatch = (qId: string, leftId: string, rightId: string) => {
    const current = answers[qId]?.matchingAnswers || [];
    const next = [...current.filter((p: { leftId: string }) => p.leftId !== leftId), { leftId, rightId }];
    setAnswers({ ...answers, [qId]: { questionId: qId, matchingAnswers: next } });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h2 className="section-title">Интерактивное тестирование</h2>
      {questions.map((q, idx) => (
        <fieldset key={q.id} className="card min-w-0 space-y-3 p-4">
          <legend className="mb-1 break-words px-1 text-base font-bold text-slate-900">
            {idx + 1}. {q.prompt}
          </legend>
          {(q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") && (
            <div className="space-y-2">
              {q.type === "MULTIPLE_CHOICE" && <p className="text-sm text-slate-500">Можно выбрать несколько вариантов.</p>}
              {q.payload.options?.map((opt) => (
                <label
                  key={opt.id}
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 transition hover:border-neon-600 has-[:checked]:border-neon-600 has-[:checked]:bg-neon-50"
                >
                  <input
                    type={q.type === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                    name={q.id}
                    checked={(answers[q.id]?.selectedOptionIds || []).includes(opt.id)}
                    onChange={() => handleOptionSelect(q.id, opt.id, q.type === "MULTIPLE_CHOICE")}
                    className="h-4 w-4 shrink-0 accent-[#2f4bff]"
                  />
                  <span className="min-w-0 break-words text-slate-900">{opt.text}</span>
                </label>
              ))}
            </div>
          )}
          {q.type === "MATCHING" && (
            <div className="space-y-3">
              {q.payload.matchingPairs?.map((pair) => (
                <div key={pair.leftId} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <span className="min-w-0 break-words rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 sm:w-1/2">
                    {pair.leftText}
                  </span>
                  <select
                    className="input sm:w-1/2"
                    aria-label={`Соответствие для «${pair.leftText}»`}
                    value={answers[q.id]?.matchingAnswers?.find((m: { leftId: string }) => m.leftId === pair.leftId)?.rightId || ""}
                    onChange={(e) => handleMatch(q.id, pair.leftId, e.target.value)}
                  >
                    <option value="">Выберите</option>
                    {q.payload.matchingPairs?.map((r) => (
                      <option key={r.rightId} value={r.rightId}>
                        {r.rightText}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
          {q.type === "OPEN_ANSWER" && (
            <input
              type="text"
              placeholder="Введите ваш ответ"
              aria-label={`Ответ на вопрос ${idx + 1}`}
              value={answers[q.id]?.textAnswer || ""}
              onChange={(e) => handleTextChange(q.id, e.target.value)}
              className="input"
            />
          )}
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() => onSubmit(answers)}
        disabled={disabled}
        className="btn btn-primary btn-lg btn-block"
      >
        {disabled ? "Отправляем ответы…" : "Завершить тест и отправить результаты"}
      </button>
    </div>
  );
};
