/**
 * Контрактные сценарии блока 2.5: задания, сдачи, проверка, материалы. Сам файл по ссылке не запрашивается:
 * в Node /storage без обработчика отдачи (R4), раздача PHP проверяется тестами Pest.
 * Ссылки на файлы нормализуются (подпись и случайная часть имени в PHP — осознанные отличия).
 */

const MISSING = "00000000-0000-4000-8000-000000000000";

export const scenarios = [
  {
    name: "задания и материалы",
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

      const course = await api.call("курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Задания ${api.run}` } });
      const cid = course.body?.id;
      const mod = await api.call("модуль", "POST", `/v1/courses/${cid}/modules`, { token: teacher.token, body: { title: "Модуль" } });
      const lesson = await api.call("урок", "POST", `/v1/modules/${mod.body?.id}/lessons`, { token: teacher.token, body: { title: "Урок", content: "Текст" } });
      const lid = lesson.body?.id;
      // Попытки чужого преподавателя идут в отдельный курс: в Node они проходят и иначе исказили бы основной.
      const sideCourse = await api.call("запасной курс", "POST", "/v1/courses", { token: teacher.token, body: { title: `Запасной ${api.run}` } });
      const sideMod = await api.call("запасной модуль", "POST", `/v1/courses/${sideCourse.body?.id}/modules`, { token: teacher.token, body: { title: "Модуль" } });
      const sideLesson = await api.call("запасной урок", "POST", `/v1/modules/${sideMod.body?.id}/lessons`, { token: teacher.token, body: { title: "Запасной" } });
      await api.call("запись", "POST", `/v1/courses/${cid}/enroll`, { token: student.token, body: {} });

      await api.call("задание студентом", "POST", `/v1/lessons/${lid}/assignments`, { token: student.token, body: { title: "Т" } });
      await api.call("задание чужим преподавателем", "POST", `/v1/lessons/${sideLesson.body?.id}/assignments`, { token: other.token, body: { title: "Чужое" } });
      await api.call("задание без названия", "POST", `/v1/lessons/${lid}/assignments`, { token: teacher.token, body: { title: "  " } });
      await api.call("задание в несуществующем уроке", "POST", `/v1/lessons/${MISSING}/assignments`, { token: teacher.token, body: { title: "Т" } });
      await api.call("задание: нецелый балл", "POST", `/v1/lessons/${sideLesson.body?.id}/assignments`, { token: teacher.token, body: { title: "Нецелый", maxScore: 12.5 } });
      const a1 = await api.call("создание задания", "POST", `/v1/lessons/${lid}/assignments`, {
        token: teacher.token,
        body: { title: "  Сделать сайт ", description: "Описание", maxScore: 50, dueDate: "2027-01-15T10:00:00.000Z" },
      });
      const aid = a1.body?.id;
      await api.call("задание по умолчанию", "POST", `/v1/lessons/${lid}/assignments`, { token: teacher.token, body: { title: "Второе", maxScore: "abc", description: "" } });
      const side = await api.call("запасное задание", "POST", `/v1/lessons/${sideLesson.body?.id}/assignments`, { token: teacher.token, body: { title: "Запасное" } });

      await api.call("список заданий урока", "GET", `/v1/lessons/${lid}/assignments`, { token: student.token });
      await api.call("список заданий без записи", "GET", `/v1/lessons/${lid}/assignments`, { token: outsider.token });
      await api.call("моя сдача: пока нет", "GET", `/v1/assignments/${aid}/my-submission`, { token: student.token });

      await api.call("сдача без записи", "POST", `/v1/assignments/${side.body?.id}/submit`, { token: outsider.token, body: { content: "чужой ответ" } });
      await api.call("сдача: пусто", "POST", `/v1/assignments/${aid}/submit`, { token: student.token, body: {} });
      await api.call("сдача: нет задания", "POST", `/v1/assignments/${MISSING}/submit`, { token: student.token, body: { content: "x" } });
      await api.call("сдача текстом", "POST", `/v1/assignments/${aid}/submit`, { token: student.token, body: { content: "Мой ответ" } });
      await api.call("сдача с файлом", "POST", `/v1/assignments/${aid}/submit`, {
        token: student.token,
        form: { fields: { content: "Вот файл" }, file: { name: "report.txt", content: "отчёт" } },
      });
      await api.call("сдача только файлом", "POST", `/v1/assignments/${aid}/submit`, { token: student.token, form: { file: { name: "second.txt", content: "второй" } } });
      const mine = await api.call("моя сдача", "GET", `/v1/assignments/${aid}/my-submission`, { token: student.token });
      const sid = mine.body?.id;

      await api.call("оценка чужим преподавателем", "POST", `/v1/submissions/${sid}/grade`, { token: other.token, body: { score: 1 } });
      await api.call("оценка студентом", "POST", `/v1/submissions/${sid}/grade`, { token: student.token, body: { score: 50 } });
      await api.call("оценка: нет сдачи", "POST", `/v1/submissions/${MISSING}/grade`, { token: teacher.token, body: { score: 1 } });
      await api.call("оценка", "POST", `/v1/submissions/${sid}/grade`, { token: teacher.token, body: { score: 45, feedback: "Отлично" } });
      await api.call("оценка выше максимума", "POST", `/v1/submissions/${sid}/grade`, { token: teacher.token, body: { score: 999 } });
      await api.call("оценка: мусор", "POST", `/v1/submissions/${sid}/grade`, { token: teacher.token, body: { score: "abc", feedback: "" } });
      await api.call("оценка: нецелая", "POST", `/v1/submissions/${sid}/grade`, { token: teacher.token, body: { score: 7.5 } });
      await api.call("оценка итоговая", "POST", `/v1/submissions/${sid}/grade`, { token: teacher.token, body: { score: 40, feedback: "Хорошо" } });

      await api.call("задания курса", "GET", `/v1/courses/${cid}/assignments`, { token: teacher.token });
      await api.call("задания курса чужим преподавателем", "GET", `/v1/courses/${cid}/assignments`, { token: other.token });
      await api.call("задания курса студентом", "GET", `/v1/courses/${cid}/assignments`, { token: student.token });
      await api.call("мои задания", "GET", "/v1/me/assignments", { token: student.token });
      await api.call("мои задания без записей", "GET", "/v1/me/assignments", { token: outsider.token });

      const m1 = await api.call("материал", "POST", `/v1/lessons/${lid}/materials`, {
        token: teacher.token,
        form: { fields: { title: "  Конспект " }, file: { name: "notes.txt", content: "Привет, мир", type: "text/plain" } },
      });
      await api.call("материал без названия", "POST", `/v1/lessons/${lid}/materials`, { token: teacher.token, form: { file: { name: "plain.txt", content: "x" } } });
      await api.call("материал без файла", "POST", `/v1/lessons/${lid}/materials`, { token: teacher.token, form: { fields: { title: "Нет файла" } } });
      await api.call("материал студентом", "POST", `/v1/lessons/${lid}/materials`, { token: student.token, form: { file: { name: "a.txt", content: "x" } } });
      await api.call("материал чужим преподавателем", "POST", `/v1/lessons/${sideLesson.body?.id}/materials`, { token: other.token, form: { file: { name: "foreign.txt", content: "x" } } });
      await api.call("материал: серверный скрипт", "POST", `/v1/lessons/${sideLesson.body?.id}/materials`, { token: teacher.token, form: { file: { name: "evil.php", content: "<?php echo 1;" } } });
      await api.call("список материалов", "GET", `/v1/lessons/${lid}/materials`, { token: student.token });
      await api.call("список материалов без записи", "GET", `/v1/lessons/${lid}/materials`, { token: outsider.token });
      await api.call("удаление материала студентом", "DELETE", `/v1/materials/${m1.body?.id}`, { token: student.token });
      await api.call("удаление материала", "DELETE", `/v1/materials/${m1.body?.id}`, { token: teacher.token });
      await api.call("удаление: нет материала", "DELETE", `/v1/materials/${m1.body?.id}`, { token: teacher.token });

      await api.call("удаление задания чужим преподавателем", "DELETE", `/v1/assignments/${side.body?.id}`, { token: other.token });
      await api.call("удаление задания студентом", "DELETE", `/v1/assignments/${aid}`, { token: student.token });
      await api.call("удаление задания", "DELETE", `/v1/assignments/${aid}`, { token: teacher.token });
      await api.call("после удаления: список", "GET", `/v1/lessons/${lid}/assignments`, { token: student.token });
    },
    differences: {
      "задание чужим преподавателем": "R5 — задания добавляет только владелец курса или администратор",
      "задание в несуществующем уроке": "Node: ошибка внешнего ключа без ответа; PHP: 404",
      "задание: нецелый балл": "Node молча отбрасывает дробную часть (12.5 → 12); PHP: 400",
      "список заданий без записи": "R7 — задания видят записанные, владелец и администратор (Node отдавал всем)",
      "сдача без записи": "R7 — сдавать задания могут только записанные (Node принимал от любого)",
      "оценка чужим преподавателем": "R5 — оценивает владелец курса или администратор",
      "оценка: нецелая": "Node: нецелая оценка ломает запрос без ответа; PHP округляет до целого",
      "задания курса чужим преподавателем": "R6 — сдачи с email студентов видит только владелец курса или администратор",
      "материал чужим преподавателем": "R5 — материалы загружает только владелец курса или администратор",
      "материал: серверный скрипт": "PHP отклоняет исполняемые на сервере и Windows-файлы (php, exe, bat…); Node принимал любой тип",
      "список материалов без записи": "R7 — материалы видят записанные, владелец и администратор",
      "удаление задания чужим преподавателем": "R5 — удаляет владелец курса или администратор",
    },
  },
];
