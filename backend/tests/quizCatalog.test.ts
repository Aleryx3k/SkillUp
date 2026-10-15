import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/prisma";
import { publicMatchingPairs, resolveMatchingAnswers } from "../src/services/quizPublic";
import { auth, cleanupUsers, createCourse, enroll, register, req, signFor, unique, type TestUser } from "./helpers";

const users: TestUser[] = [];

async function reg(role: "STUDENT" | "TEACHER" = "STUDENT"): Promise<TestUser> {
  const u = await register(role);
  users.push(u);
  return u;
}

/** Администратор создаётся прямо в БД: регистрация через API выдаёт только STUDENT/TEACHER. */
async function regAdmin(): Promise<TestUser> {
  const base = await reg("TEACHER");
  await prisma.user.update({ where: { id: base.id }, data: { role: "ADMIN" } });
  return base;
}

afterAll(async () => {
  // Курсы, тесты и попытки уходят каскадом вместе с пользователями.
  await cleanupUsers(users);
});

interface QuizFixture {
  courseId: string;
  courseTitle: string;
  lessonId: string;
  quizId: string;
  title: string;
  questions: { id: string; type: string }[];
}

/** Курс с модулем, уроком и тестом из четырёх вопросов (по 2 балла): выбор, мульти-выбор, сопоставление, открытый. */
async function makeQuiz(teacher: TestUser, title = unique("Тест")): Promise<QuizFixture> {
  const course = await createCourse(teacher.token);
  const mod = await req().post(`/v1/courses/${course.id}/modules`).set(auth(teacher.token)).send({ title: "Модуль" });
  expect(mod.status).toBe(200);
  const lesson = await req()
    .post(`/v1/modules/${mod.body.id}/lessons`)
    .set(auth(teacher.token))
    .send({ title: "Урок с тестом", content: "Текст" });
  expect(lesson.status).toBe(200);

  const quiz = await req()
    .post(`/v1/lessons/${lesson.body.id}/quizzes`)
    .set(auth(teacher.token))
    .send({
      title,
      passingScore: 70,
      questions: [
        {
          type: "SINGLE_CHOICE",
          prompt: "Какой тег описывает основной контент?",
          points: 2,
          payload: {
            options: [
              { id: "a", text: "<main>", isCorrect: true },
              { id: "b", text: "<div>", isCorrect: false },
            ],
          },
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "Выберите семантические элементы",
          points: 2,
          payload: {
            options: [
              { id: "a", text: "<article>", isCorrect: true },
              { id: "b", text: "<section>", isCorrect: true },
              { id: "c", text: "<b>", isCorrect: false },
            ],
          },
        },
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
        {
          type: "OPEN_ANSWER",
          prompt: "Аббревиатура стандарта доступности веб-контента?",
          points: 2,
          payload: { correctAnswers: ["WCAG"], caseSensitive: false },
        },
      ],
    });
  expect(quiz.status).toBe(200);

  return {
    courseId: course.id,
    courseTitle: course.title,
    lessonId: lesson.body.id,
    quizId: quiz.body.id,
    title,
    questions: quiz.body.questions.map((q: { id: string; type: string }) => ({ id: q.id, type: q.type })),
  };
}

/** Ответы на тест: «all» — всё верно (100%), «half» — верны два первых вопроса (50%), «none» — без ответов (0%). */
/** Верная пара «левая часть → правая часть» по тексту: id в выдаче непрозрачные, угадать по ним нельзя. */
const MATCH_TEXT: Record<string, string> = { "<nav>": "Навигация", "<footer>": "Подвал", "<aside>": "Боковая колонка" };

type ServedPair = { leftId: string; leftText: string; rightId: string; rightText: string };

/** Пары в том виде, в каком их видит студент (GET /v1/me/quizzes/:id). */
async function servedPairs(student: TestUser, fx: QuizFixture): Promise<ServedPair[]> {
  const res = await req().get(`/v1/me/quizzes/${fx.quizId}`).set(auth(student.token));
  expect(res.status).toBe(200);
  return res.body.questions.find((x: { type: string }) => x.type === "MATCHING").payload.matchingPairs;
}

async function answersFor(student: TestUser, fx: QuizFixture, mode: "all" | "half" | "none") {
  if (mode === "none") return {};
  const byType = Object.fromEntries(fx.questions.map((q) => [q.type, q.id]));
  const answers: Record<string, unknown> = {
    [byType.SINGLE_CHOICE]: { questionId: byType.SINGLE_CHOICE, selectedOptionIds: ["a"] },
    [byType.MULTIPLE_CHOICE]: { questionId: byType.MULTIPLE_CHOICE, selectedOptionIds: ["a", "b"] },
  };
  if (mode === "all") {
    const pairs = await servedPairs(student, fx);
    answers[byType.MATCHING] = {
      questionId: byType.MATCHING,
      matchingAnswers: pairs.map((p) => ({
        leftId: p.leftId,
        rightId: pairs.find((r) => r.rightText === MATCH_TEXT[p.leftText])!.rightId,
      })),
    };
    answers[byType.OPEN_ANSWER] = { questionId: byType.OPEN_ANSWER, textAnswer: "wcag" };
  }
  return answers;
}

async function submit(student: TestUser, fx: QuizFixture, mode: "all" | "half" | "none") {
  const res = await req()
    .post(`/v1/quizzes/${fx.quizId}/submit`)
    .set(auth(student.token))
    .send({ answers: await answersFor(student, fx, mode) });
  expect(res.status).toBe(200);
  return res.body as { percentage: number; passed: boolean };
}

const catalog = async (user: TestUser) => {
  const res = await req().get("/v1/me/quizzes").set(auth(user.token));
  expect(res.status).toBe(200);
  return res.body as Array<Record<string, any>>;
};

describe("каталог тестов", () => {
  it("все три эндпоинта требуют токен", async () => {
    expect((await req().get("/v1/me/quizzes")).status).toBe(401);
    expect((await req().get("/v1/me/quiz-attempts")).status).toBe(401);
    expect((await req().get("/v1/me/quizzes/00000000-0000-4000-8000-000000000000")).status).toBe(401);
  });

  it("студент видит тесты только курсов, на которые записан", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const mine = await makeQuiz(teacher);
    const other = await makeQuiz(teacher);

    expect((await catalog(student)).some((q) => q.id === mine.quizId)).toBe(false);

    await enroll(student.token, mine.courseId);
    const list = await catalog(student);
    expect(list.some((q) => q.id === other.quizId)).toBe(false);

    const item = list.find((q) => q.id === mine.quizId)!;
    expect(item).toMatchObject({
      title: mine.title,
      lessonId: mine.lessonId,
      lessonTitle: "Урок с тестом",
      courseId: mine.courseId,
      courseTitle: mine.courseTitle,
      questionCount: 4,
      passingScore: 70,
      attempts: 0,
      bestScore: null,
      passed: false,
      lastAttemptAt: null,
    });
  });

  it("считает попытки студента: число, лучший результат, «сдан», дату последней", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const rival = await reg();
    const fx = await makeQuiz(teacher);
    await enroll(student.token, fx.courseId);
    await enroll(rival.token, fx.courseId);

    // Чужие попытки в каталог студента не попадают.
    await submit(rival, fx, "all");

    await submit(student, fx, "none");
    const afterFail = (await catalog(student)).find((q) => q.id === fx.quizId)!;
    expect(afterFail).toMatchObject({ attempts: 1, bestScore: 0, passed: false });

    await submit(student, fx, "half");
    const afterHalf = (await catalog(student)).find((q) => q.id === fx.quizId)!;
    expect(afterHalf).toMatchObject({ attempts: 2, bestScore: 50, passed: false });

    await submit(student, fx, "all");
    const afterPass = (await catalog(student)).find((q) => q.id === fx.quizId)!;
    expect(afterPass).toMatchObject({ attempts: 3, bestScore: 100, passed: true, avgScore: 50 });
    expect(Number.isNaN(Date.parse(afterPass.lastAttemptAt))).toBe(false);
  });

  it("история попыток: только свои, новые сверху, лимит работает", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const rival = await reg();
    const fx = await makeQuiz(teacher);
    await enroll(student.token, fx.courseId);
    await enroll(rival.token, fx.courseId);

    const empty = await req().get("/v1/me/quiz-attempts").set(auth(student.token));
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);

    await submit(student, fx, "none");
    await submit(rival, fx, "all");
    await submit(student, fx, "all");

    const res = await req().get("/v1/me/quiz-attempts").set(auth(student.token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    // новая попытка (100%) раньше старой (0%)
    expect(res.body[0]).toMatchObject({
      quizId: fx.quizId,
      quizTitle: fx.title,
      courseId: fx.courseId,
      courseTitle: fx.courseTitle,
      lessonId: fx.lessonId,
      score: 100,
      passed: true,
      passingScore: 70,
    });
    expect(res.body[1]).toMatchObject({ score: 0, passed: false });
    expect(Date.parse(res.body[0].submittedAt)).toBeGreaterThanOrEqual(Date.parse(res.body[1].submittedAt));

    const limited = await req().get("/v1/me/quiz-attempts?limit=1").set(auth(student.token));
    expect(limited.body).toHaveLength(1);
    expect(limited.body[0].score).toBe(100);

    // мусорный limit не ломает ответ
    const garbage = await req().get("/v1/me/quiz-attempts?limit=abc").set(auth(student.token));
    expect(garbage.status).toBe(200);
    expect(garbage.body).toHaveLength(2);
  });

  it("тест для прохождения не выдаёт верные ответы", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const fx = await makeQuiz(teacher);
    await enroll(student.token, fx.courseId);

    const res = await req().get(`/v1/me/quizzes/${fx.quizId}`).set(auth(student.token));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: fx.quizId, title: fx.title, passingScore: 70, courseId: fx.courseId, lessonId: fx.lessonId });
    expect(res.body.questions).toHaveLength(4);

    const raw = JSON.stringify(res.body);
    expect(raw).not.toContain("isCorrect");
    expect(raw).not.toContain("correctAnswers");
    expect(raw).not.toContain("caseSensitive");
    expect(raw).not.toContain("WCAG");

    const q = (type: string) => res.body.questions.find((x: { type: string }) => x.type === type);
    expect(q("SINGLE_CHOICE").payload.options).toEqual([
      { id: "a", text: "<main>" },
      { id: "b", text: "<div>" },
    ]);
    expect(q("OPEN_ANSWER").payload).toEqual({});
  });

  it("пары сопоставления перемешаны, но остаются проверяемыми", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const fx = await makeQuiz(teacher);
    await enroll(student.token, fx.courseId);

    const arrangements = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const pairs = await servedPairs(student, fx);

      // левые части на своих местах, текст сохранён, а id непрозрачные: l1/r1… в выдаче нет
      expect(pairs.map((p) => p.leftText)).toEqual(["<nav>", "<footer>", "<aside>"]);
      expect(pairs.map((p) => p.rightText).sort()).toEqual(["Боковая колонка", "Навигация", "Подвал"]);
      for (const p of pairs) {
        expect(p.leftId).toMatch(/^l[0-9a-f]{16}$/);
        expect(p.rightId).toMatch(/^r[0-9a-f]{16}$/);
      }
      arrangements.add(pairs.map((p) => p.rightText).join());
    }
    // порядок меняется от запроса к запросу: по одной выдаче его не «выучить»
    // (шанс, что 12 раз подряд выпала одна и та же из 6 перестановок, около 3·10⁻⁹)
    expect(arrangements.size).toBeGreaterThan(1);

    // Верное сопоставление по тексту (через выданные id) даёт 100%.
    const result = await submit(student, fx, "all");
    expect(result.percentage).toBe(100);
    expect(result.passed).toBe(true);
  });

  it("XP за тест считается по набранным баллам (4 за балл), а не по процентам", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const fx = await makeQuiz(teacher); // 4 вопроса по 2 балла = 8 баллов
    await enroll(student.token, fx.courseId);

    await submit(student, fx, "half"); // верны два вопроса = 4 балла = 16 XP
    let rating = await req().get("/v1/rating/me").set(auth(student.token));
    expect(rating.body.xp.quizzes).toBe(16);

    await submit(student, fx, "all"); // ещё 8 баллов = 32 XP, всего 48, а не 100×4 + 50×4
    rating = await req().get("/v1/rating/me").set(auth(student.token));
    expect(rating.body.xp.quizzes).toBe(48);
  });

  it("исходные id пар не принимаются: ответ нельзя подобрать по шаблону l1→r1", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const fx = await makeQuiz(teacher);
    await enroll(student.token, fx.courseId);

    const byType = Object.fromEntries(fx.questions.map((q) => [q.type, q.id]));
    const res = await req()
      .post(`/v1/quizzes/${fx.quizId}/submit`)
      .set(auth(student.token))
      .send({
        answers: {
          [byType.SINGLE_CHOICE]: { questionId: byType.SINGLE_CHOICE, selectedOptionIds: ["a"] },
          [byType.MULTIPLE_CHOICE]: { questionId: byType.MULTIPLE_CHOICE, selectedOptionIds: ["a", "b"] },
          [byType.MATCHING]: {
            questionId: byType.MATCHING,
            matchingAnswers: [
              { leftId: "l1", rightId: "r1" },
              { leftId: "l2", rightId: "r2" },
              { leftId: "l3", rightId: "r3" },
            ],
          },
          [byType.OPEN_ANSWER]: { questionId: byType.OPEN_ANSWER, textAnswer: "wcag" },
        },
      });
    expect(res.status).toBe(200);
    // три вопроса из четырёх верны (по 2 балла), сопоставление не засчитано: 6 из 8
    expect(res.body.percentage).toBe(75);
    expect(res.body.detailedResults.find((d: { questionId: string }) => d.questionId === byType.MATCHING).isCorrect).toBe(false);
  });

  it("GET /v1/lessons/:id тоже не раскрывает пары сопоставления", async () => {
    const teacher = await reg("TEACHER");
    const student = await reg();
    const fx = await makeQuiz(teacher);
    await enroll(student.token, fx.courseId);

    const res = await req().get(`/v1/lessons/${fx.lessonId}`).set(auth(student.token));
    expect(res.status).toBe(200);
    const raw = JSON.stringify(res.body);
    expect(raw).not.toMatch(/"(left|right)Id":"[lr]\d"/);
    expect(raw).not.toContain("isCorrect");
    expect(raw).not.toContain("correctAnswers");
    expect(raw).not.toContain("caseSensitive");
  });

  it("попытка без записи на курс — 403, без answers — 400 (а не зависший запрос)", async () => {
    const teacher = await reg("TEACHER");
    const outsider = await reg();
    const student = await reg();
    const fx = await makeQuiz(teacher);
    await enroll(student.token, fx.courseId);

    const denied = await req().post(`/v1/quizzes/${fx.quizId}/submit`).set(auth(outsider.token)).send({ answers: {} });
    expect(denied.status).toBe(403);

    const noBody = await req().post(`/v1/quizzes/${fx.quizId}/submit`).set(auth(student.token)).send({});
    expect(noBody.status).toBe(400);
    const badBody = await req().post(`/v1/quizzes/${fx.quizId}/submit`).set(auth(student.token)).send({ answers: "x" });
    expect(badBody.status).toBe(400);
  });

  it("перестановка правых частей равномерна: запрета на «своё» место нет, он сам бы выдал ответ", () => {
    const two = [
      { leftId: "l1", leftText: "A", rightId: "r1", rightText: "a" },
      { leftId: "l2", leftText: "B", rightId: "r2", rightText: "b" },
    ];
    const q = "11111111-1111-1111-1111-111111111111";

    // random → почти 1: обмена нет, исходный порядок допустим (при запрете «своего» места его никогда не будет)
    expect(publicMatchingPairs(q, two, () => 0.999999).map((p) => p.rightText)).toEqual(["a", "b"]);

    // при двух парах встречаются оба расклада примерно поровну; вариант «только обмен» выдал бы ответ целиком
    let kept = 0;
    let swapped = 0;
    for (let i = 0; i < 400; i++) {
      const [first] = publicMatchingPairs(q, two);
      if (first.rightText === "a") kept++;
      else swapped++;
    }
    expect(kept).toBeGreaterThan(100);
    expect(swapped).toBeGreaterThan(100);

    // одна пара и пустой список не ломаются, исходные объекты не мутируются
    expect(publicMatchingPairs(q, [two[0]])).toHaveLength(1);
    expect(publicMatchingPairs(q, [])).toEqual([]);
    expect(two[0].rightId).toBe("r1");
    expect(two[1].rightId).toBe("r2");
  });

  it("непрозрачные id: стабильны для вопроса, различаются между вопросами и расшифровываются обратно", () => {
    const pairs = [{ leftId: "l1", leftText: "A", rightId: "r1", rightText: "a" }];
    const q1 = "11111111-1111-1111-1111-111111111111";
    const q2 = "22222222-2222-2222-2222-222222222222";

    const a = publicMatchingPairs(q1, pairs)[0];
    expect(publicMatchingPairs(q1, pairs)[0]).toEqual(a);
    expect(publicMatchingPairs(q2, pairs)[0].leftId).not.toBe(a.leftId);
    expect(a.leftId).not.toContain("l1");

    const questions = [{ id: q1, type: "MATCHING", payload: { matchingPairs: pairs } }];
    const resolved = resolveMatchingAnswers(questions, { [q1]: { questionId: q1, matchingAnswers: [{ leftId: a.leftId, rightId: a.rightId }] } });
    expect(resolved[q1].matchingAnswers).toEqual([{ leftId: "l1", rightId: "r1" }]);

    // исходный id и мусор не расшифровываются
    const raw = resolveMatchingAnswers(questions, { [q1]: { questionId: q1, matchingAnswers: [{ leftId: "l1", rightId: "r1" }] } });
    expect(raw[q1].matchingAnswers).toEqual([{ leftId: "__invalid__", rightId: "__invalid__" }]);
  });

  it("доступ к тесту: не записанным — 403, неизвестный или кривой id — 404", async () => {
    const teacher = await reg("TEACHER");
    const outsider = await reg();
    const fx = await makeQuiz(teacher);

    const denied = await req().get(`/v1/me/quizzes/${fx.quizId}`).set(auth(outsider.token));
    expect(denied.status).toBe(403);
    expect(denied.body.error).toBeTruthy();
    expect(JSON.stringify(denied.body)).not.toContain("isCorrect");

    // Преподаватель курса тоже проходит тест только как записанный студент.
    const teacherTry = await req().get(`/v1/me/quizzes/${fx.quizId}`).set(auth(teacher.token));
    expect(teacherTry.status).toBe(403);

    const missing = await req().get("/v1/me/quizzes/00000000-0000-4000-8000-000000000000").set(auth(outsider.token));
    expect(missing.status).toBe(404);

    const malformed = await req().get("/v1/me/quizzes/not-a-uuid").set(auth(outsider.token));
    expect(malformed.status).toBe(404);
  });

  it("преподаватель видит тесты только своих курсов; попытки и средний балл — по всем студентам", async () => {
    const teacher = await reg("TEACHER");
    const stranger = await reg("TEACHER");
    const s1 = await reg();
    const s2 = await reg();
    const mine = await makeQuiz(teacher);
    const foreign = await makeQuiz(stranger);
    await enroll(s1.token, mine.courseId);
    await enroll(s2.token, mine.courseId);

    const before = (await catalog(teacher)).find((q) => q.id === mine.quizId)!;
    expect(before).toMatchObject({ attempts: 0, bestScore: null, avgScore: null, students: 0, passed: null, questionCount: 4 });

    await submit(s1, mine, "none"); // 0
    await submit(s1, mine, "all"); // 100
    await submit(s2, mine, "half"); // 50

    const list = await catalog(teacher);
    expect(list.some((q) => q.id === foreign.quizId)).toBe(false);
    expect(list.every((q) => q.courseId === mine.courseId)).toBe(true);

    const stat = list.find((q) => q.id === mine.quizId)!;
    expect(stat).toMatchObject({ attempts: 3, bestScore: 100, avgScore: 50, students: 2, passed: null });
    expect(Number.isNaN(Date.parse(stat.lastAttemptAt))).toBe(false);
  });

  it("администратор видит тесты всех курсов", async () => {
    const admin = await regAdmin();
    const teacherA = await reg("TEACHER");
    const teacherB = await reg("TEACHER");
    const a = await makeQuiz(teacherA);
    const b = await makeQuiz(teacherB);

    const list = await catalog(admin);
    const ids = list.map((q) => q.id);
    expect(ids).toContain(a.quizId);
    expect(ids).toContain(b.quizId);
    expect(list.find((q) => q.id === a.quizId)!.passed).toBeNull();

    // Роль читается из БД, а не из токена: студент с токеном «ADMIN» чужие тесты не получает.
    const student = await reg();
    const forged = await req().get("/v1/me/quizzes").set(auth(signFor(student.id, "ADMIN")));
    expect(forged.status).toBe(200);
    expect(forged.body.some((q: { id: string }) => q.id === a.quizId)).toBe(false);
  });
});
