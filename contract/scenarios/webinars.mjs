/**
 * Контрактные сценарии блока 2.8 (HTTP-часть): вебинары, посещаемость, отчёт, опрос, история чата, запись.
 * WebSocket-чат (/ws) проверяется отдельно. Название комнаты случайно и нормализуется; JWT Jitsi сравнивается по полям.
 */

const MISSING = "00000000-0000-4000-8000-000000000000";

const claims = (jwt) => {
  const c = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
  return { aud: c.aud, iss: c.iss, sub: c.sub, moderator: c.moderator, user: c.context.user, features: c.context.features, ttl: c.exp - (c.iat ?? c.exp - 4 * 3600) };
};

export const scenarios = [
  {
    name: "вебинары",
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
      const course = await api.call("курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Вебинары ${api.run}` } });
      const cid = course.body?.id;
      const sideCourse = await api.call("запасной курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Запасной ${api.run}` } });
      await api.call("запись", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });

      const body = { courseId: cid, title: "Разбор домашнего задания", startTime: "2027-02-01T10:00:00.000Z", endTime: "2027-02-01T11:00:00.000Z" };
      await api.call("вебинар студентом", "POST", "/v1/webinars", { token: student.token, body });
      await api.call("вебинар без токена", "POST", "/v1/webinars", { body });
      await api.call("вебинар чужим преподавателем", "POST", "/v1/webinars", { token: other.token, body: { ...body, courseId: sideCourse.body?.id, title: "Чужой" } });
      await api.call("вебинар: мусорные даты", "POST", "/v1/webinars", { token: teacher.token, body: { ...body, startTime: "завтра" } });
      await api.call("вебинар: нет курса", "POST", "/v1/webinars", { token: teacher.token, body: { ...body, courseId: MISSING } });
      const w = await api.call("создание вебинара", "POST", "/v1/webinars", { token: teacher.token, body });
      const wid = w.body?.id;

      await api.call("детали студентом", "GET", `/v1/webinars/${wid}`, { token: student.token });
      await api.call("детали ведущим", "GET", `/v1/webinars/${wid}`, { token: teacher.token });
      await api.call("детали посторонним", "GET", `/v1/webinars/${wid}`, { token: outsider.token });
      await api.call("детали: нет вебинара", "GET", `/v1/webinars/${MISSING}`, { token: student.token });
      await api.call("токен студента", "GET", `/v1/webinars/${wid}/token`, {
        token: student.token,
        project: (t) => ({ ...t, token: claims(t.token) }),
      });
      await api.call("токен ведущего", "GET", `/v1/webinars/${wid}/token`, { token: teacher.token, project: (t) => ({ ...t, token: claims(t.token) }) });
      await api.call("токен постороннего", "GET", `/v1/webinars/${wid}/token`, { token: outsider.token });
      await api.call("эфир: включить", "POST", `/v1/webinars/${wid}/live`, { token: teacher.token, body: { isLive: true } });
      await api.call("эфир студентом", "POST", `/v1/webinars/${wid}/live`, { token: student.token, body: { isLive: false } });
      await api.call("эфир: строка", "POST", `/v1/webinars/${wid}/live`, { token: teacher.token, body: { isLive: "true" } });

      await api.call("посещаемость: вход", "POST", `/v1/webinars/${wid}/attendance`, { token: student.token, body: {}, project: (r) => ({ status: "ok", durationSec: r.durationSec }) });
      await api.call("посещаемость: повтор", "POST", `/v1/webinars/${wid}/attendance`, { token: student.token, body: {}, project: (r) => ({ durationSec: r.durationSec <= 5 }) });
      await api.call("посещаемость посторонним", "POST", `/v1/webinars/${wid}/attendance`, { token: outsider.token, body: {} });
      await api.call("выход", "POST", `/v1/webinars/${wid}/attendance/leave`, { token: student.token, body: {}, project: (r) => ({ ok: r.ok, small: r.durationSec <= 5 }) });
      await api.call("выход без входа", "POST", `/v1/webinars/${wid}/attendance/leave`, { token: outsider.token, body: {} });
      await api.call("отчёт", "GET", `/v1/webinars/${wid}/report`, {
        token: teacher.token,
        project: (r) => ({ ...r, participants: r.participants.map((p) => ({ ...p, durationSec: p.durationSec <= 5 ? "<5" : p.durationSec })), summary: { ...r.summary, avgDurationSec: r.summary.avgDurationSec <= 5 ? "<5" : r.summary.avgDurationSec, maxDurationSec: r.summary.maxDurationSec <= 5 ? "<5" : r.summary.maxDurationSec } }),
      });
      await api.call("отчёт студентом", "GET", `/v1/webinars/${wid}/report`, { token: student.token });
      await api.call("отчёт чужим преподавателем", "GET", `/v1/webinars/${wid}/report`, { token: other.token });

      await api.call("опрос: пусто", "GET", `/v1/webinars/${wid}/poll`, { token: student.token });
      await api.call("опрос: голос", "POST", `/v1/webinars/${wid}/poll`, { token: student.token, body: { optionIndex: 1 } });
      await api.call("опрос: строкой", "POST", `/v1/webinars/${wid}/poll`, { token: teacher.token, body: { optionIndex: "2" } });
      await api.call("опрос: переголосование", "POST", `/v1/webinars/${wid}/poll`, { token: student.token, body: { optionIndex: 0 } });
      await api.call("опрос: мусор", "POST", `/v1/webinars/${wid}/poll`, { token: student.token, body: { optionIndex: 9 } });
      await api.call("опрос: дробное", "POST", `/v1/webinars/${wid}/poll`, { token: student.token, body: { optionIndex: 1.5 } });
      await api.call("опрос посторонним", "GET", `/v1/webinars/${wid}/poll`, { token: outsider.token });
      await api.call("история чата", "GET", `/v1/webinars/${wid}/messages`, { token: student.token });
      await api.call("история чата посторонним", "GET", `/v1/webinars/${wid}/messages`, { token: outsider.token });

      await api.call("запись студентом", "POST", `/v1/webinars/${wid}/recording`, { token: student.token, form: { file: { name: "r.mp4", content: "видео", type: "video/mp4" } } });
      await api.call("запись без файла", "POST", `/v1/webinars/${wid}/recording`, { token: teacher.token, form: { fields: { x: "1" } } });
      await api.call("запись: загрузка", "POST", `/v1/webinars/${wid}/recording`, { token: teacher.token, form: { file: { name: "Запись 1.MP4", content: "видео", type: "video/mp4" } } });
      await api.call("запись: ссылка студенту", "GET", `/v1/webinars/${wid}/recording`, { token: student.token });
      await api.call("запись: ссылка постороннему", "GET", `/v1/webinars/${wid}/recording`, { token: outsider.token });
      await api.call("запись: не видео", "POST", `/v1/webinars/${wid}/recording`, { token: teacher.token, form: { file: { name: "notes.txt", content: "x", type: "text/plain" } } });
      await api.call("запись: удаление студентом", "DELETE", `/v1/webinars/${wid}/recording`, { token: student.token });
      await api.call("запись: удаление", "DELETE", `/v1/webinars/${wid}/recording`, { token: teacher.token });
      await api.call("запись после удаления", "GET", `/v1/webinars/${wid}/recording`, { token: student.token });
      await api.call("запись: нет вебинара", "GET", `/v1/webinars/${MISSING}/recording`, { token: student.token });
    },
    differences: {
      "вебинар чужим преподавателем": "R5 — вебинар создаёт владелец курса или администратор (Node пускал любого преподавателя)",
      "вебинар: мусорные даты": "Node: неверная дата ломает запрос без ответа; PHP: 400",
      "вебинар: нет курса": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "токен студента": "в токене студента livestreaming = false (в Node true у всех: студент мог бы запустить трансляцию, если она включена на Jitsi)",
      "запись: не видео": "PHP принимает только видео- и аудиофайлы (список расширений в WebinarController); Node — любой файл",
    },
  },
];
