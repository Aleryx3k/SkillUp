/**
 * Контрактные сценарии блока 2.4: создание и сдача тестов, каталог, попытки, тест для прохождения.
 * Правые части пар перемешиваются случайно, а непрозрачные id зависят от секрета бэкенда, поэтому
 * выдача пар сравнивается через проекцию: тексты слева по порядку, тексты справа без учёта порядка.
 */

const MISSING = "00000000-0000-4000-8000-000000000000";
const MATCH_TEXT = { "<nav>": "Навигация", "<footer>": "Подвал", "<aside>": "Боковая колонка" };

const quizBody = (title) => ({
  title,
  passingScore: 70,
  questions: [
    { type: "SINGLE_CHOICE", prompt: "Какой тег описывает основной контент?", points: 2, payload: { options: [{ id: "a", text: "<main>", isCorrect: true }, { id: "b", text: "<div>", isCorrect: false }] } },
    { type: "MULTIPLE_CHOICE", prompt: "Выберите семантические элементы", points: 2, payload: { options: [{ id: "a", text: "<article>", isCorrect: true }, { id: "b", text: "<section>", isCorrect: true }, { id: "c", text: "<b>", isCorrect: false }] } },
    {
      type: "MATCHING",
      prompt: "Сопоставьте тег и назначение",
      points: 2,
      payload: {
        matchingPairs: [
          { leftId: "l1", leftText: "<nav>", rightId: "r1", rightText: "Навигация" },
          { leftId: "l2", leftText: "<footer>", rightId: "r2", rightText: "Подвал" },
          { leftId: "l3", leftText: "<aside>", rightId: "r3", rightText: "Боковая колонка" },
        ],
      },
    },
    { type: "OPEN_ANSWER", prompt: "Аббревиатура стандарта доступности?", points: 2, payload: { correctAnswers: ["WCAG"], caseSensitive: false } },
  ],
});

/** Выдача теста без случайных частей: тексты и порядок вопросов, правые части пар отсортированы. */
const servedShape = (quiz) => ({
  ...quiz,
  questions: quiz.questions.map((q) => ({
    ...q,
    payload: q.payload.matchingPairs
      ? { left: q.payload.matchingPairs.map((p) => p.leftText), right: q.payload.matchingPairs.map((p) => p.rightText).sort() }
      : q.payload,
  })),
});

export const scenarios = [
  {
    name: "тесты: создание, сдача, каталог",
    async run(api) {
      const reg = async (label) => {
        const r = await api.call(`регистрация: ${label}`, "POST", "/v1/auth/register", { body: { email: api.email(label), password: "secret123", fullName: `Участник ${label}` } });
        return { id: r.body?.user?.id, token: r.body?.token };
      };
      const teacher = await reg("teacher");
      const other = await reg("other-teacher");
      const student = await reg("student");
      const outsider = await reg("outsider");
      api.promote(teacher.id, "TEACHER");
      api.promote(other.id, "TEACHER");

      const course = await api.call("курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Тесты ${api.run}` } });
      const cid = course.body?.id;
      const mod = await api.call("модуль", "POST", `/v1/courses/${cid}/modules`, { token: teacher.token, body: { title: "Модуль" } });
      const lesson = await api.call("урок", "POST", `/v1/modules/${mod.body?.id}/lessons`, { token: teacher.token, body: { title: "Урок с тестом", content: "Текст" } });
      const lid = lesson.body?.id;
      // Попытки чужого преподавателя идут в отдельный курс: в Node они проходят и иначе попали бы в каталог основного.
      const sideCourse = await api.call("запасной курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Запасной ${api.run}` } });
      const sideMod = await api.call("запасной модуль", "POST", `/v1/courses/${sideCourse.body?.id}/modules`, { token: teacher.token, body: { title: "Модуль" } });
      const side = await api.call("запасной урок", "POST", `/v1/modules/${sideMod.body?.id}/lessons`, { token: teacher.token, body: { title: "Запасной" } });

      await api.call("тест студентом", "POST", `/v1/lessons/${lid}/quizzes`, { token: student.token, body: quizBody("Т") });
      await api.call("тест чужим преподавателем", "POST", `/v1/lessons/${side.body?.id}/quizzes`, { token: other.token, body: quizBody("Чужой") });
      await api.call("тест: неизвестный тип", "POST", `/v1/lessons/${lid}/quizzes`, { token: teacher.token, body: { title: "Т", questions: [{ type: "NOPE", prompt: "В" }] } });
      await api.call("тест: тип не указан", "POST", `/v1/lessons/${lid}/quizzes`, { token: teacher.token, body: { title: "Т", questions: [{ prompt: "В" }] } });
      await api.call("тест в несуществующем уроке", "POST", `/v1/lessons/${MISSING}/quizzes`, { token: teacher.token, body: quizBody("Т") });
      await api.call("тест без вопросов", "POST", `/v1/lessons/${side.body?.id}/quizzes`, { token: teacher.token, body: { title: "Пустой" } });
      const quiz = await api.call("создание теста", "POST", `/v1/lessons/${lid}/quizzes`, { token: teacher.token, body: quizBody(`Тест ${api.run}`) });
      const qid = quiz.body?.id;
      const byType = Object.fromEntries((quiz.body?.questions ?? []).map((q) => [q.type, q.id]));

      await api.call("каталог без записи", "GET", "/v1/me/quizzes", { token: student.token });
      await api.call("тест для прохождения без записи", "GET", `/v1/me/quizzes/${qid}`, { token: student.token });
      await api.call("сдача без записи", "POST", `/v1/quizzes/${qid}/submit`, { token: outsider.token, body: { answers: {} } });
      await api.call("запись", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });

      const served = await api.call("тест для прохождения", "GET", `/v1/me/quizzes/${qid}`, { token: student.token, project: servedShape });
      await api.call("тест: кривой id", "GET", "/v1/me/quizzes/not-a-uuid", { token: student.token });
      await api.call("тест: нет такого", "GET", `/v1/me/quizzes/${MISSING}`, { token: student.token });
      await api.call("тест для прохождения: преподаватель", "GET", `/v1/me/quizzes/${qid}`, { token: teacher.token });
      await api.call("урок с тестом", "GET", `/v1/lessons/${lid}`, {
        token: student.token,
        project: (l) => ({ ...l, quizzes: l.quizzes.map((x) => ({ ...x, questions: x.questions.map((q) => servedShape({ questions: [q] }).questions[0]) })) }),
      });

      const pairs = served.body?.questions?.find((q) => q.type === "MATCHING")?.payload?.matchingPairs ?? [];
      const rightByText = Object.fromEntries(pairs.map((p) => [p.rightText, p.rightId]));
      const all = {
        [byType.SINGLE_CHOICE]: { selectedOptionIds: ["a"] },
        [byType.MULTIPLE_CHOICE]: { selectedOptionIds: ["b", "a"] },
        [byType.MATCHING]: { matchingAnswers: pairs.map((p) => ({ leftId: p.leftId, rightId: rightByText[MATCH_TEXT[p.leftText]] })) },
        [byType.OPEN_ANSWER]: { textAnswer: "  wcag " },
      };
      const half = { [byType.SINGLE_CHOICE]: all[byType.SINGLE_CHOICE], [byType.MULTIPLE_CHOICE]: all[byType.MULTIPLE_CHOICE] };
      const guess = { ...all, [byType.MATCHING]: { matchingAnswers: [{ leftId: "l1", rightId: "r1" }, { leftId: "l2", rightId: "r2" }, { leftId: "l3", rightId: "r3" }] } };
      const shape = (r) => ({ ...r, detailedResults: r.detailedResults.map((d) => ({ isCorrect: d.isCorrect, points: d.points })), submissionId: "<id>" });

      await api.call("сдача: пусто", "POST", `/v1/quizzes/${qid}/submit`, { token: student.token, body: { answers: {} }, project: shape });
      await api.call("сдача: половина", "POST", `/v1/quizzes/${qid}/submit`, { token: student.token, body: { answers: half }, project: shape });
      await api.call("сдача: подбор id пар", "POST", `/v1/quizzes/${qid}/submit`, { token: student.token, body: { answers: guess }, project: shape });
      await api.call("сдача: всё верно", "POST", `/v1/quizzes/${qid}/submit`, { token: student.token, body: { answers: all }, project: shape });
      await api.call("сдача без answers", "POST", `/v1/quizzes/${qid}/submit`, { token: student.token, body: {} });
      await api.call("сдача: answers строкой", "POST", `/v1/quizzes/${qid}/submit`, { token: student.token, body: { answers: "x" } });
      await api.call("сдача: answers массивом", "POST", `/v1/quizzes/${qid}/submit`, { token: student.token, body: { answers: [] } });
      await api.call("сдача несуществующего теста", "POST", `/v1/quizzes/${MISSING}/submit`, { token: student.token, body: { answers: {} } });
      await api.call("сдача: преподаватель", "POST", `/v1/quizzes/${qid}/submit`, { token: teacher.token, body: { answers: {} } });

      await api.call("каталог студента", "GET", "/v1/me/quizzes", { token: student.token });
      await api.call("каталог преподавателя", "GET", "/v1/me/quizzes", {
        token: teacher.token,
        project: (list) => list.filter((q) => q.id === qid),
      });
      await api.call("попытки", "GET", "/v1/me/quiz-attempts", { token: student.token, project: (list) => list.map((a) => ({ ...a, id: "<id>" })).sort((x, y) => x.score - y.score) });
      await api.call("попытки: limit=1", "GET", "/v1/me/quiz-attempts?limit=1", { token: student.token, project: (list) => list.length });
      await api.call("попытки: limit=abc", "GET", "/v1/me/quiz-attempts?limit=abc", { token: student.token, project: (list) => list.length });
      await api.call("попытки: limit=2x", "GET", "/v1/me/quiz-attempts?limit=2x", { token: student.token, project: (list) => list.length });
    },
    differences: {
      "тест чужим преподавателем": "R5 — тест добавляет только владелец курса или администратор",
      "тест в несуществующем уроке": "Node: ошибка внешнего ключа без ответа; PHP: 404",
    },
  },
];
