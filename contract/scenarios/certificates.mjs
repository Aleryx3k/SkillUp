/**
 * Контрактные сценарии блока 2.6: сертификаты и аналитика. Код сертификата случаен (нормализуется),
 * содержимое PDF не сравнивается (другая библиотека) — проверяется тестами Pest.
 */

const MISSING = "00000000-0000-4000-8000-000000000000";

export const scenarios = [
  {
    name: "сертификаты и аналитика",
    async run(api) {
      const reg = async (label) => {
        const r = await api.call(`регистрация: ${label}`, "POST", "/v1/auth/register", { body: { email: api.email(label), password: "secret123", fullName: `Участник ${label}` } });
        return { id: r.body?.user?.id, token: r.body?.token };
      };
      const teacher = await reg("teacher");
      const other = await reg("other-teacher");
      const student = await reg("student");
      const second = await reg("second");
      api.promote(teacher.id, "TEACHER");
      api.promote(other.id, "TEACHER");

      const course = await api.call("курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Сертификаты ${api.run}` } });
      const cid = course.body?.id;
      const mod = await api.call("модуль", "POST", `/v1/courses/${cid}/modules`, { token: teacher.token, body: { title: "Модуль" } });
      const lesson = await api.call("урок", "POST", `/v1/modules/${mod.body?.id}/lessons`, { token: teacher.token, body: { title: "Урок", content: "Текст" } });
      const quiz = await api.call("тест", "POST", `/v1/lessons/${lesson.body?.id}/quizzes`, {
        token: teacher.token,
        body: { title: "Т", questions: [{ type: "OPEN_ANSWER", prompt: "Ответ?", points: 2, payload: { correctAnswers: ["да"], caseSensitive: false } }] },
      });
      const qid = quiz.body?.questions?.[0]?.id;

      await api.call("сертификат без записи", "POST", `/v1/courses/${cid}/certificate`, { token: student.token, body: {} });
      await api.call("запись", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });
      await api.call("запись второго", "POST", `/v1/courses/${cid}/enroll`, { token: second.token, body: {} });
      await api.call("сертификат: курс не завершён", "POST", `/v1/courses/${cid}/certificate`, { token: student.token, body: {} });
      await api.call("прохождение урока", "POST", `/v1/lessons/${lesson.body?.id}/complete`, { token: student.token, body: {} });
      await api.call("сдача теста", "POST", `/v1/quizzes/${quiz.body?.id}/submit`, { token: student.token, body: { answers: { [qid]: { textAnswer: "да" } } }, project: (r) => ({ percentage: r.percentage }) });
      await api.call("сдача теста: неверно", "POST", `/v1/quizzes/${quiz.body?.id}/submit`, { token: second.token, body: { answers: { [qid]: { textAnswer: "нет" } } }, project: (r) => ({ percentage: r.percentage }) });

      const cert = await api.call("выдача сертификата", "POST", `/v1/courses/${cid}/certificate`, { token: student.token, body: {} });
      await api.call("повторная выдача", "POST", `/v1/courses/${cid}/certificate`, { token: student.token, body: {} });
      await api.call("сертификат несуществующего курса", "POST", `/v1/courses/${MISSING}/certificate`, { token: student.token, body: {} });
      await api.call("мои сертификаты", "GET", "/v1/certificates", { token: student.token });
      await api.call("мои сертификаты: пусто", "GET", "/v1/certificates", { token: second.token });
      const code = cert.body?.certificateCode;
      await api.call("проверка по коду", "GET", `/v1/certificates/verify/${code}`);
      await api.call("проверка: нет такого", "GET", "/v1/certificates/verify/0000000000000000");
      await api.call("проверка: другой регистр", "GET", `/v1/certificates/verify/${String(code).toLowerCase()}`);

      await api.call("аналитика курса", "GET", `/v1/analytics/course/${cid}`, { token: teacher.token, project: (r) => ({ ...r, enrollments: r.enrollments.sort((a, b) => a.user.email.localeCompare(b.user.email)) }) });
      await api.call("аналитика курса чужим преподавателем", "GET", `/v1/analytics/course/${cid}`, { token: other.token });
      await api.call("аналитика курса студентом", "GET", `/v1/analytics/course/${cid}`, { token: student.token });
      await api.call("аналитика несуществующего курса", "GET", `/v1/analytics/course/${MISSING}`, { token: teacher.token });
      await api.call("сводка преподавателя", "GET", "/v1/analytics/overview", { token: teacher.token });
      await api.call("сводка без курсов", "GET", "/v1/analytics/overview", { token: other.token });
      await api.call("сводка студентом", "GET", "/v1/analytics/overview", { token: student.token });
    },
    differences: {
      "выдача сертификата": "файл назван по коду проверки (/storage/certs/<код>.pdf), а не по паре студент-курс, как в Node: так по ссылке нельзя узнать, закончил ли студент курс",
      "повторная выдача": "то же имя файла",
      "мои сертификаты": "то же имя файла",
      "аналитика курса чужим преподавателем": "R5/R6 — статистику курса с email студентов видит владелец или администратор (Node отдавал любому преподавателю)",
      "аналитика несуществующего курса": "Node: 200 с нулями; PHP: 404",
    },
  },
];
