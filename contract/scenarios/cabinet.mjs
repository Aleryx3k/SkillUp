/**
 * Контрактные сценарии блока 2.7: кабинет, события, практика, уведомления, рейтинг.
 * Данные в базах накапливаются от прогонов и различаются между Node и PHP, поэтому списки сужаются до
 * записей текущего прогона (в названии — идентификатор прогона), а места и общие счётчики не сравниваются.
 */

const MISSING = "00000000-0000-4000-8000-000000000000";

export const scenarios = [
  {
    name: "кабинет, события, практика, уведомления, рейтинг",
    async run(api) {
      const reg = async (label) => {
        const r = await api.call(`регистрация: ${label}`, "POST", "/v1/auth/register", { body: { email: api.email(label), password: "secret123", fullName: `Участник ${label} ${api.run}` } });
        return { id: r.body?.user?.id, token: r.body?.token };
      };
      const teacher = await reg("teacher");
      const student = await reg("student");
      const rival = await reg("rival");
      const nuller = await reg("nuller");
      api.promote(teacher.id, "TEACHER");

      const course = await api.call("курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Кабинет ${api.run}` } });
      const cid = course.body?.id;
      const mod = await api.call("модуль", "POST", `/v1/courses/${cid}/modules`, { token: teacher.token, body: { title: "Модуль" } });
      const lesson = await api.call("урок", "POST", `/v1/modules/${mod.body?.id}/lessons`, { token: teacher.token, body: { title: "Урок", content: "Текст", orderNum: 1 } });
      const lid = lesson.body?.id;
      await api.call("урок 2", "POST", `/v1/modules/${mod.body?.id}/lessons`, { token: teacher.token, body: { title: "Урок 2", orderNum: 2 } });
      await api.call("запись", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });
      const mineOnly = (list) => list.filter((c) => c.title === `Кабинет ${api.run}`);

      // ---- кабинет
      await api.call("кабинет без токена", "GET", "/v1/me/dashboard");
      await api.call("кабинет", "GET", "/v1/me/dashboard", { token: student.token, project: (d) => ({ keys: Object.keys(d).sort(), courses: mineOnly(d.courses), xp: d.rating.xp, upcoming: d.upcomingWebinar }) });
      await api.call("курсы кабинета", "GET", "/v1/me/courses", { token: student.token, project: mineOnly });
      await api.call("прохождение урока", "POST", `/v1/lessons/${lid}/complete`, { token: student.token, body: {} });
      await api.call("курсы кабинета после урока", "GET", "/v1/me/courses", { token: student.token, project: mineOnly });

      // ---- заметки и настройки
      await api.call("заметка: пусто", "GET", `/v1/lessons/${lid}/note`, { token: student.token });
      await api.call("заметка: сохранение", "PUT", `/v1/lessons/${lid}/note`, { token: student.token, body: { content: "Пересмотреть циклы" } });
      await api.call("заметка: обновление", "PUT", `/v1/lessons/${lid}/note`, { token: student.token, body: { content: "Разобрал while" } });
      await api.call("заметка: чтение", "GET", `/v1/lessons/${lid}/note`, { token: student.token });
      await api.call("заметка: чужая", "GET", `/v1/lessons/${lid}/note`, { token: rival.token });
      await api.call("заметка: число", "PUT", `/v1/lessons/${lid}/note`, { token: student.token, body: { content: 42 } });
      await api.call("заметка: нет урока", "PUT", `/v1/lessons/${MISSING}/note`, { token: student.token, body: { content: "x" } });
      await api.call("настройки по умолчанию", "GET", "/v1/me/preferences", { token: student.token });
      await api.call("настройки: сохранение", "PATCH", "/v1/me/preferences", { token: student.token, body: { nick: "  Аня ", theme: "dark", city: "Казань", widgets: { wx: 0, st: 1, top: 1, ev: 0, junk: 1 } } });
      await api.call("настройки: плохая тема", "PATCH", "/v1/me/preferences", { token: student.token, body: { theme: "neon" } });
      await api.call("настройки: длинный ник", "PATCH", "/v1/me/preferences", { token: student.token, body: { nick: "я".repeat(30), city: "г".repeat(80) } });
      await api.call("настройки: null", "PATCH", "/v1/me/preferences", { token: nuller.token, body: { nick: null, city: null } });
      await api.call("настройки: пустые виджеты", "PATCH", "/v1/me/preferences", { token: student.token, body: { widgets: {} } });

      // ---- события
      const title = `Событие ${api.run}`;
      const mine = (list) => list.filter((e) => e.title.startsWith(`Событие ${api.run}`));
      await api.call("событие студентом", "POST", "/v1/events", { token: student.token, body: { title, startAt: "2027-01-15T10:00:00.000Z" } });
      await api.call("событие без названия", "POST", "/v1/events", { token: teacher.token, body: { startAt: "2027-01-15T10:00:00.000Z" } });
      const open = await api.call("событие", "POST", "/v1/events", { token: teacher.token, body: { title, kind: "хакатон", startAt: "2027-01-15T10:00:00.000Z", capacity: 5, place: "Лаборатория" } });
      const tight = await api.call("тесное событие", "POST", "/v1/events", { token: teacher.token, body: { title: `${title} тесное`, startAt: "2027-01-16T10:00:00.000Z", capacity: 1 } });
      await api.call("событие: нецелая вместимость", "POST", "/v1/events", { token: teacher.token, body: { title: `Дробное ${api.run}`, startAt: "2027-01-17T10:00:00.000Z", capacity: 2.5 } });
      await api.call("событие: мусорная вместимость", "POST", "/v1/events", { token: teacher.token, body: { title: `Мусор ${api.run}`, startAt: "2027-01-18", capacity: "abc" } });
      await api.call("событие: дата без времени", "POST", "/v1/events", { token: teacher.token, body: { title: `${title} дата`, startAt: "2027-01-19" } });
      await api.call("события", "GET", "/v1/events", { token: student.token, project: mine });
      await api.call("запись на событие", "POST", `/v1/events/${open.body?.id}/rsvp`, { token: student.token, body: {} });
      await api.call("список после записи", "GET", "/v1/events", { token: student.token, project: mine });
      await api.call("отмена записи", "POST", `/v1/events/${open.body?.id}/rsvp`, { token: student.token, body: {} });
      await api.call("запись на тесное", "POST", `/v1/events/${tight.body?.id}/rsvp`, { token: student.token, body: {} });
      await api.call("тесное заполнено", "POST", `/v1/events/${tight.body?.id}/rsvp`, { token: rival.token, body: {} });
      await api.call("запись на несуществующее", "POST", `/v1/events/${MISSING}/rsvp`, { token: student.token, body: {} });
      await api.call("удаление события студентом", "DELETE", `/v1/events/${open.body?.id}`, { token: student.token });
      await api.call("удаление события", "DELETE", `/v1/events/${open.body?.id}`, { token: teacher.token });
      await api.call("удаление: нет события", "DELETE", `/v1/events/${MISSING}`, { token: teacher.token });

      // ---- практика
      const ctr = (list) => list.filter((t) => t.code.startsWith("ctr"));
      await api.call("практика", "GET", "/v1/lab/tasks", { token: rival.token, project: ctr });
      await api.call("практика: выполнение", "POST", "/v1/lab/tasks/ctr1/complete", { token: rival.token, body: {} });
      await api.call("практика: повтор", "POST", "/v1/lab/tasks/ctr1/complete", { token: rival.token, body: {} });
      await api.call("практика: нет задания", "POST", "/v1/lab/tasks/nope/complete", { token: rival.token, body: {} });
      await api.call("практика после", "GET", "/v1/lab/tasks", { token: rival.token, project: (list) => ctr(list).map((t) => ({ ...t, completedAt: t.completedAt ? "<date>" : null })) });

      // ---- уведомления: задание создаёт уведомление записанным
      const a = await api.call("задание", "POST", `/v1/lessons/${lid}/assignments`, { token: teacher.token, body: { title: "Задание для уведомления", maxScore: 10 } });
      await api.call("сдача задания", "POST", `/v1/assignments/${a.body?.id}/submit`, { token: student.token, body: { content: "ответ" } });
      const sub = await api.call("моя сдача", "GET", `/v1/assignments/${a.body?.id}/my-submission`, { token: student.token });
      await api.call("оценка", "POST", `/v1/submissions/${sub.body?.id}/grade`, { token: teacher.token, body: { score: 9, feedback: "Хорошо" } });
      const notes = (list) => list.map((n) => ({ ...n, id: "<id>" })).sort((x, y) => x.title.localeCompare(y.title));
      await api.call("уведомления", "GET", "/v1/me/notifications", { token: student.token, project: notes });
      await api.call("уведомления: счётчик", "GET", "/v1/me/notifications/unread-count", { token: student.token });
      const listed = await api.call("уведомления: число", "GET", "/v1/me/notifications", { token: student.token, project: (l) => l.length });
      const nid = (listed.body ?? []).find((n) => n.title.startsWith("Новое задание"))?.id;
      await api.call("прочитать одно", "POST", `/v1/notifications/${nid}/read`, { token: student.token, body: {} });
      await api.call("прочитать чужое", "POST", `/v1/notifications/${nid}/read`, { token: rival.token, body: {} });
      await api.call("прочитать несуществующее", "POST", `/v1/notifications/${MISSING}/read`, { token: student.token, body: {} });
      await api.call("счётчик после одного", "GET", "/v1/me/notifications/unread-count", { token: student.token });
      await api.call("прочитать все", "POST", "/v1/me/notifications/read-all", { token: student.token, body: {} });
      await api.call("счётчик после всех", "GET", "/v1/me/notifications/unread-count", { token: student.token });

      // ---- рейтинг
      await api.call("активность", "POST", "/v1/me/activity", { token: student.token, body: {} });
      await api.call("рейтинг студента", "GET", "/v1/rating/me", { token: student.token, project: (r) => ({ xp: r.xp, streak: r.streak, week: r.week, achievements: r.achievements, levelProgressPercent: r.levelProgressPercent, keys: Object.keys(r).sort(), top: r.top.length <= 3 }) });
      await api.call("рейтинг преподавателя", "GET", "/v1/rating/me", { token: teacher.token, project: (r) => ({ xp: r.xp, myRank: r.myRank, streak: r.streak }) });
      await api.call("таблица лидеров", "GET", "/v1/rating", {
        token: student.token,
        project: (r) => ({
          mine: r.rows.filter((x) => [student.id, rival.id].includes(x.userId)).map((x) => ({ name: x.name, xp: x.xp, levelName: x.levelName, isMe: x.isMe, userId: "<id>" })),
          rankedFromOne: r.rows[0]?.rank === 1,
          meListed: r.myRank > 0,
        }),
      });
    },
    differences: {
      "заметка: нет урока": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "настройки: null": "Node сохранял ник и город как строку «null»; PHP очищает ник и возвращает город по умолчанию",
      "событие: нецелая вместимость": "Node молча усекает дробь (2.5 → 2); PHP: 400",
      "событие: мусорная вместимость": "Node: мусор, массив и отрицательное число молча дают «без ограничения» (0); PHP: 400, чтобы опечатка не создавала событие без лимита",
    },
  },
];

