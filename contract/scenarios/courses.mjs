/**
 * Контрактные сценарии блока 2.3: курсы, модули, уроки, запись, прогресс, форум, расписание.
 * Преподавателей делает хук promote (прямо в базе): в PHP регистрация создаёт только студента (D7).
 * Шаги, где Node вешает запрос («нет ответа»), сравниваются как осознанные отличия.
 */

const MISSING = "00000000-0000-4000-8000-000000000000";

export const scenarios = [
  {
    name: "курсы, уроки, прогресс",
    async run(api) {
      const reg = async (label) => {
        const r = await api.call(`регистрация: ${label}`, "POST", "/v1/auth/register", { body: { email: api.email(label), password: "secret123", fullName: `Участник ${label}` } });
        return { id: r.body?.user?.id, token: r.body?.token };
      };
      const teacher = await reg("teacher");
      const other = await reg("other-teacher");
      const student = await reg("student");
      api.promote(teacher.id, "TEACHER");
      api.promote(other.id, "TEACHER");

      await api.call("каталог без токена", "GET", "/v1/courses");
      await api.call("курс студентом", "POST", "/v1/courses", { token: student.token, body: { title: "Курс" } });
      const course = await api.call("создание курса", "POST", "/v1/courses", {
        token: teacher.token,
        body: { title: `Курс ${api.run}`, description: "описание", track: 1 },
      });
      await api.call("курс без названия", "POST", "/v1/courses", { token: teacher.token, body: { description: "x" } });
      const cid = course.body?.id;

      const mod = await api.call("модуль", "POST", `/v1/courses/${cid}/modules`, { token: teacher.token, body: { title: "Модуль 1", orderNum: 2 } });
      await api.call("модуль без номера", "POST", `/v1/courses/${cid}/modules`, { token: teacher.token, body: { title: "Модуль 0" } });
      await api.call("модуль студентом", "POST", `/v1/courses/${cid}/modules`, { token: student.token, body: { title: "М" } });
      // Попытки чужого преподавателя идут в отдельный курс: в Node они проходят и иначе исказили бы прогресс основного курса.
      const side = await api.call("запасной курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Запасной ${api.run}` } });
      const sideModule = await api.call("запасной модуль", "POST", `/v1/courses/${side.body?.id}/modules`, { token: teacher.token, body: { title: "Запасной модуль" } });
      await api.call("модуль чужим преподавателем", "POST", `/v1/courses/${side.body?.id}/modules`, { token: other.token, body: { title: "Чужой" } });
      await api.call("модуль в несуществующем курсе", "POST", `/v1/courses/${MISSING}/modules`, { token: teacher.token, body: { title: "М" } });
      const mid = mod.body?.id;

      const lesson1 = await api.call("урок", "POST", `/v1/modules/${mid}/lessons`, { token: teacher.token, body: { title: "Урок 1", content: "Текст", orderNum: 1 } });
      const lesson2 = await api.call("урок без текста", "POST", `/v1/modules/${mid}/lessons`, { token: teacher.token, body: { title: "Урок 2", orderNum: 2 } });
      await api.call("урок чужим преподавателем", "POST", `/v1/modules/${sideModule.body?.id}/lessons`, { token: other.token, body: { title: "Чужой" } });
      await api.call("урок в несуществующем модуле", "POST", `/v1/modules/${MISSING}/lessons`, { token: teacher.token, body: { title: "У" } });

      await api.call("детали курса", "GET", `/v1/courses/${cid}`, { token: student.token });
      await api.call("детали несуществующего курса", "GET", `/v1/courses/${MISSING}`, { token: student.token });
      await api.call("каталог", "GET", "/v1/courses", {
        token: student.token,
        project: (list) => list.filter((c) => c.id === cid),
      });

      await api.call("урок без записи", "GET", `/v1/lessons/${lesson1.body?.id}`, { token: student.token });
      await api.call("прохождение без записи", "POST", `/v1/lessons/${lesson1.body?.id}/complete`, { token: student.token, body: {} });
      await api.call("запись на курс", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });
      await api.call("повторная запись", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });
      await api.call("запись на несуществующий курс", "POST", `/v1/courses/${MISSING}/enroll`, { token: student.token, body: {} });
      await api.call("детали курса после записи", "GET", `/v1/courses/${cid}`, { token: student.token });
      await api.call("каталог после записи", "GET", "/v1/courses", { token: student.token, project: (list) => list.filter((c) => c.id === cid) });
      await api.call("урок после записи", "GET", `/v1/lessons/${lesson1.body?.id}`, { token: student.token });
      await api.call("несуществующий урок", "GET", `/v1/lessons/${MISSING}`, { token: student.token });
      await api.call("урок: владелец", "GET", `/v1/lessons/${lesson1.body?.id}`, { token: teacher.token });

      await api.call("прохождение урока 1", "POST", `/v1/lessons/${lesson1.body?.id}/complete`, { token: student.token, body: {} });
      await api.call("мои записи: прогресс 50", "GET", "/v1/me/enrollments", { token: student.token });
      await api.call("прохождение урока 2", "POST", `/v1/lessons/${lesson2.body?.id}/complete`, { token: student.token, body: {} });
      await api.call("мои записи: курс пройден", "GET", "/v1/me/enrollments", { token: student.token });
    },
    differences: {
      "курс без названия": "Node: отсутствующее название ломает запрос без ответа (пустую строку и пробелы принимал); PHP: 400 на пустое, пробельное и не строковое название (D2)",
      "детали курса": "R7 — без записи нет текста уроков, ссылок на видео, комнат вебинаров и email преподавателя",
      "каталог": "R7 — то же для каталога: без записи только структура курса",
      "модуль чужим преподавателем": "R5 — править курс может только владелец или администратор (Node пускал любого преподавателя)",
      "модуль в несуществующем курсе": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "урок чужим преподавателем": "R5 — добавлять уроки может только владелец курса или администратор",
      "урок в несуществующем модуле": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "урок без записи": "R7 — урок открывается только записанным студентам, владельцу и администратору",
      "прохождение без записи": "R7 — без записи нет ни прогресса, ни XP (Node засчитывал)",
      "запись на несуществующий курс": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "мои записи: прогресс 50": "в Node модули и уроки здесь не отсортированы (порядок строк в базе); PHP сортирует по порядковому номеру, как каталог",
      "мои записи: курс пройден": "то же: порядок модулей и уроков — по порядковому номеру",
    },
  },
  {
    name: "форум и расписание",
    async run(api) {
      const reg = async (label) => {
        const r = await api.call(`регистрация: ${label}`, "POST", "/v1/auth/register", { body: { email: api.email(label), password: "secret123", fullName: `Участник ${label}` } });
        return { id: r.body?.user?.id, token: r.body?.token };
      };
      const teacher = await reg("teacher");
      const other = await reg("other-teacher");
      const student = await reg("student");
      api.promote(teacher.id, "TEACHER");
      api.promote(other.id, "TEACHER");
      const course = await api.call("курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Форум ${api.run}` } });
      const cid = course.body?.id;
      await api.call("запись", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });

      const thread = await api.call("новая тема", "POST", `/v1/forum/${cid}`, { token: student.token, body: { title: "Вопрос", content: "Как сделать сетку?" } });
      const tid = thread.body?.id;
      await api.call("тема без текста", "POST", `/v1/forum/${cid}`, { token: student.token, body: { title: "Только заголовок" } });
      await api.call("тема в несуществующем курсе", "POST", `/v1/forum/${MISSING}`, { token: student.token, body: { title: "Т", content: "С" } });
      await api.call("ответ в тему", "POST", `/v1/forum/thread/${tid}/posts`, { token: teacher.token, body: { content: "Попробуйте grid" } });
      await api.call("ответ в несуществующую тему", "POST", `/v1/forum/thread/${MISSING}/posts`, { token: student.token, body: { content: "С" } });
      await api.call("ответ без текста", "POST", `/v1/forum/thread/${tid}/posts`, { token: student.token, body: {} });
      await api.call("список тем", "GET", `/v1/forum/${cid}`, { token: student.token });
      await api.call("список тем несуществующего курса", "GET", `/v1/forum/${MISSING}`, { token: student.token });

      await api.call("решено студентом", "POST", `/v1/forum/thread/${tid}/resolve`, { token: student.token, body: {} });
      await api.call("решено: переключение", "POST", `/v1/forum/thread/${tid}/resolve`, { token: teacher.token, body: {} });
      await api.call("решено: переключение назад", "POST", `/v1/forum/thread/${tid}/resolve`, { token: teacher.token, body: {} });
      await api.call("решено: true", "POST", `/v1/forum/thread/${tid}/resolve`, { token: teacher.token, body: { isResolved: true } });
      await api.call("решено: строка", "POST", `/v1/forum/thread/${tid}/resolve`, { token: teacher.token, body: { isResolved: "true" } });
      await api.call("решено чужим преподавателем", "POST", `/v1/forum/thread/${tid}/resolve`, { token: other.token, body: {} });
      await api.call("решено: нет темы", "POST", `/v1/forum/thread/${MISSING}/resolve`, { token: teacher.token, body: {} });

      await api.call("расписание студента", "GET", "/v1/schedule", { token: student.token });
      await api.call("расписание преподавателя", "GET", "/v1/schedule", { token: teacher.token });
      await api.call("расписание без токена", "GET", "/v1/schedule");
    },
    differences: {
      "тема без текста": "Node: отсутствующий текст ломает запрос без ответа (пустую строку принимал); PHP: 400 на пустой, пробельный и не строковый текст (D2)",
      "тема в несуществующем курсе": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "ответ в несуществующую тему": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "ответ без текста": "Node: отсутствующий текст ломает запрос без ответа (пустой принимал); PHP: 400 (D2)",
      "решено: строка": "Node: строка \"true\" молча давала false; PHP: 400",
      "решено чужим преподавателем": "R5 — отмечать темы может владелец курса или администратор",
    },
  },
];
