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
}> = ({ questions, onSubmit }) => {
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
    <div className="glass mx-auto max-w-3xl space-y-8 p-6 shadow-pop">
      <h2 className="text-2xl font-bold text-slate-800">Интерактивное тестирование</h2>
      {questions.map((q, idx) => (
        <div key={q.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-lg font-semibold text-slate-700">
            {idx + 1}. {q.prompt}
          </p>
          {(q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") && (
            <div className="space-y-2">
              {q.payload.options?.map((opt) => (
                <label
                  key={opt.id}
                  className="flex cursor-pointer items-center space-x-3 rounded-xl border border-slate-200 bg-white p-2 transition hover:border-neon-300 hover:bg-neon-50"
                >
                  <input
                    type={q.type === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                    name={q.id}
                    checked={(answers[q.id]?.selectedOptionIds || []).includes(opt.id)}
                    onChange={() => handleOptionSelect(q.id, opt.id, q.type === "MULTIPLE_CHOICE")}
                    className="h-4 w-4 text-neon-600"
                  />
                  <span className="text-slate-700">{opt.text}</span>
                </label>
              ))}
            </div>
          )}
          {q.type === "MATCHING" && (
            <div className="space-y-3">
              {q.payload.matchingPairs?.map((pair) => (
                <div key={pair.leftId} className="flex items-center gap-3">
                  <span className="w-1/2 rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700">{pair.leftText}</span>
                  <select
                    className="input w-1/2"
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
              placeholder="Введите ваш ответ..."
              value={answers[q.id]?.textAnswer || ""}
              onChange={(e) => handleTextChange(q.id, e.target.value)}
              className="input"
            />
          )}
        </div>
      ))}
      <button
        onClick={() => onSubmit(answers)}
        className="btn btn-primary btn-lg btn-block"
      >
        Завершить тест и отправить результаты
      </button>
    </div>
  );
};
