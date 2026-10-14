export interface QuestionPayload {
  options?: { id: string; text: string; isCorrect?: boolean }[];
  matchingPairs?: { leftId: string; leftText: string; rightId: string; rightText: string }[];
  correctAnswers?: string[];
  caseSensitive?: boolean;
}

export interface UserAnswerPayload {
  questionId: string;
  selectedOptionIds?: string[];
  matchingAnswers?: { leftId: string; rightId: string }[];
  textAnswer?: string;
}

export class QuizEngine {
  public static evaluateSubmission(
    questions: { id: string; type: string; points: number; payload: QuestionPayload }[],
    userAnswers: Record<string, UserAnswerPayload>
  ) {
    let totalEarnedPoints = 0;
    let maxPossiblePoints = 0;

    const detailedResults = questions.map((q) => {
      maxPossiblePoints += q.points;
      const userAns = userAnswers[q.id];
      let isCorrect = false;

      if (!userAns) {
        return { questionId: q.id, isCorrect: false, points: 0 };
      }

      switch (q.type) {
        case "SINGLE_CHOICE":
        case "MULTIPLE_CHOICE": {
          const correctOptionIds = q.payload.options
            ?.filter((o) => o.isCorrect)
            .map((o) => o.id)
            .sort();
          const studentOptionIds = (userAns.selectedOptionIds || []).sort();
          isCorrect = JSON.stringify(correctOptionIds) === JSON.stringify(studentOptionIds);
          break;
        }
        case "MATCHING": {
          const pairs = q.payload.matchingPairs || [];
          const studentPairs = userAns.matchingAnswers || [];
          if (pairs.length === studentPairs.length) {
            isCorrect = pairs.every((p) =>
              studentPairs.some((sp) => sp.leftId === p.leftId && sp.rightId === p.rightId)
            );
          }
          break;
        }
        case "OPEN_ANSWER": {
          const rawInput = userAns.textAnswer || "";
          const validAnswers = q.payload.correctAnswers || [];
          if (q.payload.caseSensitive) {
            isCorrect = validAnswers.some((ans) => ans.trim() === rawInput.trim());
          } else {
            const normalizedInput = rawInput.trim().toLowerCase();
            isCorrect = validAnswers.some((ans) => ans.trim().toLowerCase() === normalizedInput);
          }
          break;
        }
      }

      const earned = isCorrect ? q.points : 0;
      totalEarnedPoints += earned;
      return { questionId: q.id, isCorrect, points: earned };
    });

    const percentage =
      maxPossiblePoints === 0 ? 0 : Math.round((totalEarnedPoints / maxPossiblePoints) * 100);

    return {
      totalEarnedPoints,
      maxPossiblePoints,
      percentage,
      detailedResults,
    };
  }
}
