# Маршруты REST: assignments, dashboard, events, lab, materials, notifications, rating

Дата: 2026-10-15. Метод: чтение кода в `A:\SkillUp\backend`. Код не менялся, сервер и тесты не запускались.

Охват: 33 маршрута из 7 файлов `backend/src/routes/`. Полный путь = `/v1` + путь из файла (так подключено в `backend/src/app.ts:45-53`). Даты в ответах — строки ISO 8601 (JSON-сериализация `Date`).

## Общие правила (относятся ко всем маршрутам ниже)

- **Аутентификация.** `authenticateToken` (`backend/src/middleware/auth.ts:10`) берёт `Authorization: <scheme> <token>` (берётся второе слово, схема не проверяется), проверяет JWT по `JWT_SECRET` и на каждый запрос читает `id` и `role` пользователя из БД. Без токена: 401 «Доступ запрещен: токен отсутствует». Битый токен: 403 «Недействительный токен». Пользователь не найден: 403 «Пользователь не найден».
- **Роли.** `requireRole([...])` (`auth.ts:34`) при отказе: 403 «Недостаточно прав доступа».
- **Ошибки.** Глобальный обработчик (`app.ts:58-64`) отвечает 500 `{"error":"Внутренняя ошибка сервера"}`, но только на ошибки, переданные через `next(err)`. Обработчики, объявленные как обычные `async` (все маршруты, кроме трёх в `dashboard.ts`, которые обёрнуты в `safe`), при исключении не отвечают вообще: Express 4 не ловит отклонённый промис, а `backend/src/index.ts:15-17` только пишет `unhandledRejection` в лог. В описаниях ниже это помечено как «без ответа».
- **Идентификаторы в путях.** Все `:id` и `:code` (кроме `/me/quizzes/:id`, где есть проверка UUID) не валидируются. Колонки `id` в `schema.prisma` объявлены как `@db.Uuid`, поэтому невалидная строка ожидаемо даёт ошибку БД, а значит «без ответа». Это следует из схемы и кода, запуском не проверено.
- **Имена полей.** JSON-поля — camelCase из моделей Prisma; колонки в БД — snake_case через `@map`.

## Оглавление

| # | Метод | Полный путь | Источник | Доступ |
|---|---|---|---|---|
| 1 | GET | /v1/lessons/:id/assignments | backend/src/routes/assignments.ts:13 | токен |
| 2 | POST | /v1/lessons/:id/assignments | backend/src/routes/assignments.ts:23 | TEACHER, ADMIN |
| 3 | GET | /v1/courses/:id/assignments | backend/src/routes/assignments.ts:53 | TEACHER, ADMIN |
| 4 | GET | /v1/assignments/:id/my-submission | backend/src/routes/assignments.ts:74 | токен |
| 5 | POST | /v1/assignments/:id/submit | backend/src/routes/assignments.ts:82 | токен |
| 6 | POST | /v1/submissions/:id/grade | backend/src/routes/assignments.ts:124 | TEACHER, ADMIN |
| 7 | GET | /v1/me/assignments | backend/src/routes/assignments.ts:152 | токен |
| 8 | DELETE | /v1/assignments/:id | backend/src/routes/assignments.ts:165 | TEACHER, ADMIN |
| 9 | GET | /v1/me/dashboard | backend/src/routes/dashboard.ts:61 | токен |
| 10 | GET | /v1/me/courses | backend/src/routes/dashboard.ts:89 | токен |
| 11 | GET | /v1/lessons/:id/note | backend/src/routes/dashboard.ts:94 | токен |
| 12 | PUT | /v1/lessons/:id/note | backend/src/routes/dashboard.ts:101 | токен |
| 13 | GET | /v1/me/preferences | backend/src/routes/dashboard.ts:112 | токен |
| 14 | PATCH | /v1/me/preferences | backend/src/routes/dashboard.ts:122 | токен |
| 15 | GET | /v1/me/quizzes | backend/src/routes/dashboard.ts:172 | токен, по роли |
| 16 | GET | /v1/me/quiz-attempts | backend/src/routes/dashboard.ts:263 | токен |
| 17 | GET | /v1/me/quizzes/:id | backend/src/routes/dashboard.ts:308 | токен + запись на курс |
| 18 | GET | /v1/events | backend/src/routes/events.ts:37 | токен |
| 19 | POST | /v1/events | backend/src/routes/events.ts:44 | TEACHER, ADMIN |
| 20 | POST | /v1/events/:id/rsvp | backend/src/routes/events.ts:66 | токен |
| 21 | DELETE | /v1/events/:id | backend/src/routes/events.ts:94 | TEACHER, ADMIN |
| 22 | GET | /v1/lab/tasks | backend/src/routes/lab.ts:9 | токен |
| 23 | POST | /v1/lab/tasks/:code/complete | backend/src/routes/lab.ts:30 | токен |
| 24 | GET | /v1/lessons/:id/materials | backend/src/routes/materials.ts:12 | токен |
| 25 | POST | /v1/lessons/:id/materials | backend/src/routes/materials.ts:21 | TEACHER, ADMIN |
| 26 | DELETE | /v1/materials/:id | backend/src/routes/materials.ts:50 | TEACHER, ADMIN |
| 27 | GET | /v1/me/notifications | backend/src/routes/notifications.ts:8 | токен |
| 28 | GET | /v1/me/notifications/unread-count | backend/src/routes/notifications.ts:18 | токен |
| 29 | POST | /v1/notifications/:id/read | backend/src/routes/notifications.ts:24 | токен |
| 30 | POST | /v1/me/notifications/read-all | backend/src/routes/notifications.ts:33 | токен |
| 31 | GET | /v1/rating/me | backend/src/routes/rating.ts:9 | токен |
| 32 | GET | /v1/rating | backend/src/routes/rating.ts:14 | токен |
| 33 | POST | /v1/me/activity | backend/src/routes/rating.ts:20 | токен |

---

## routes/assignments.ts

### GET /v1/lessons/:id/assignments
- Источник: backend/src/routes/assignments.ts:13
- Доступ: токен (любая роль). Записи на курс не проверяется.
- Вход: path `id` (lessonId). Query и тело не читаются.
- Поведение: возвращает задания урока с числом сдач, сортировка `createdAt asc`. Урок не проверяется: для неизвестного id вернётся пустой массив. Невалидный UUID — без ответа.
- Таблицы: чтение `Assignment` (`assignments`): `findMany` по `lessonId`, `include: { _count: { select: { submissions: true } } }`, `orderBy: createdAt asc`. Записи и транзакции нет.
- Ответ: `Assignment[]` = `[{ id, lessonId, title, description|null, maxScore, dueDate|null, createdAt, _count: { submissions: number } }]`.
- Для переноса: простой список. `_count.submissions` в Laravel даёт `withCount`, но поле будет `submissions_count`; для прежнего контракта нужен ресурс с вложенным `_count`.

### POST /v1/lessons/:id/assignments
- Источник: backend/src/routes/assignments.ts:23
- Доступ: токен + роли TEACHER, ADMIN (`requireRole`, строка 26). Владения курсом не проверяется: любой преподаватель может добавить задание в любой урок.
- Вход: path `id` (lessonId). JSON-тело: `title` (string, обязательно; после `trim` не пусто, иначе 400 «Укажите название задания»); `description` (string, необязательно; пусто → null); `maxScore` (number, необязательно; `Number(maxScore) > 0 ? Number(maxScore) : 100`); `dueDate` (строка даты, необязательно; `new Date(dueDate)`, пусто → null). Файлов нет.
- Поведение: создаёт задание, затем грузит урок с модулем и вызывает `Notifications.sendCourse(courseId, { type: "ASSIGNMENT_NEW", title: "Новое задание: <title>", body: <lesson.title>, link: "/lessons/<lessonId>" })`, то есть уведомление всем записанным на курс; ошибки уведомлений поглощаются внутри сервиса. Ответ 200 созданным заданием. Несуществующий `lessonId` падает на INSERT (внешний ключ), нецелый `maxScore` (например 12.5) и невалидная `dueDate` дают ошибку Prisma, в обоих случаях без ответа.
- Таблицы: запись `Assignment` (`create`); чтение `Lesson` (`findUnique`, `include: { module: true }`); в сервисе `Enrollment` (`findMany` по courseId, `select userId`) и запись `Notification` (`createMany`). Транзакции нет: задание может сохраниться без уведомлений.
- Ответ: `Assignment` = `{ id, lessonId, title, description, maxScore, dueDate, createdAt }`.
- Для переноса: `Number(maxScore) > 0` — JS-приведение (строка «abc» → 100, «12.5» → 12.5 и падение на Int). В Laravel нужна явная валидация `integer|min:1` с сохранением дефолта 100. Уведомления пишутся синхронно внутри запроса; при переносе на очередь сохранить правило «сбой уведомления не валит запрос».

### GET /v1/courses/:id/assignments
- Источник: backend/src/routes/assignments.ts:53
- Доступ: токен + роли TEACHER, ADMIN. Владения курсом (`course.teacherId`) не проверяется: преподаватель видит сдачи любого курса.
- Вход: path `id` (courseId). Тело не читается.
- Поведение: возвращает все задания курса (фильтр по цепочке урок → модуль → курс), у каждого — урок (`id`, `title`) и все сдачи со студентом (`id`, `fullName`, `email`), сдачи по `submittedAt desc`. Задания по `createdAt asc`. Пагинации нет. Ошибки не перехватываются.
- Таблицы: чтение `Assignment` (`findMany` с фильтром `lesson.module.courseId`), `Lesson` (`select id, title`), `AssignmentSubmission` (`include`), `User` (`select id, fullName, email` через `student`).
- Ответ: `[{ id, lessonId, title, description, maxScore, dueDate, createdAt, lesson: { id, title }, submissions: [{ id, assignmentId, studentId, content, fileUrl|null, status, score|null, feedback|null, submittedAt, gradedAt|null, student: { id, fullName, email } }] }]`.
- Для переноса: отдаёт email студентов преподавателям любого курса без проверки владения (персональные данные). Решить при переносе: ограничить `course.teacher_id = me` для TEACHER. Вложенная выборка с тремя уровнями связей — в Laravel `whereHas('lesson.module', ...)` + `with` с вложенными select.

### GET /v1/assignments/:id/my-submission
- Источник: backend/src/routes/assignments.ts:74
- Доступ: токен. Возвращается только сдача текущего пользователя (`studentId = req.user.id`).
- Вход: path `id` (assignmentId). Тело не читается.
- Поведение: `findUnique` по составному ключу `(assignmentId, studentId)`. Если сдачи нет, ответ — JSON `null` со статусом 200 (не 404). Существование задания и запись на курс не проверяются.
- Таблицы: чтение `AssignmentSubmission` (`assignment_submissions`) по `assignmentId_studentId` (уникальный индекс). Записи нет.
- Ответ: `AssignmentSubmission | null` = `{ id, assignmentId, studentId, content, fileUrl|null, status, score|null, feedback|null, submittedAt, gradedAt|null }`.
- Для переноса: тело `null` с кодом 200 — сохранить, если фронтенд так ждёт (фронтенд вне охвата, не проверял). Уникальность `(assignment_id, student_id)` нужна в MySQL.

### POST /v1/assignments/:id/submit
- Источник: backend/src/routes/assignments.ts:82
- Доступ: токен. Записи на курс не проверяется: сдать может любой авторизованный пользователь. Срок `dueDate` не проверяется. Сдача всегда от имени текущего пользователя.
- Вход: path `id` (assignmentId). Порядок middleware: `authenticateToken`, затем `uploadSubmission.single("file")` (multipart, поле `file`, лимит 128 MB, временная папка `storage/tmp`), затем обработчик. Поля: `content` (текст; в multipart — строка, в JSON — любое значение), `file` (опционально).
- Поведение: задание не найдено — 404 «Задание не найдено» (загруженный временный файл при этом не удаляется). Текст `content = req.body.content || ""`; если пусто после `trim` и нет файла — 400 «Добавьте текст ответа или файл». Файл сохраняется в хранилище по ключу `submissions/<filename>`, временный файл удаляется, `fileUrl = storage.publicUrl(key)`. Затем `upsert` сдачи: при повторной сдаче перезаписываются `content`, `status: "SUBMITTED"`, `score: null`, `feedback: null`, `gradedAt: null`, `submittedAt: now`; `fileUrl` меняется только если пришёл новый файл (старый файл в хранилище не удаляется). Проверки «уже оценено» нет: оценку можно сбросить пересдачей. Нестроковый `content` в JSON (например число) даёт TypeError на `trim` — без ответа.
- Таблицы: чтение `Assignment` (`findUnique`); запись `AssignmentSubmission` (`upsert` по `assignmentId_studentId`, `create` с `fileUrl || null`); файлы — через `storage` (см. сервис). Транзакции нет: при сбое upsert файл в хранилище остаётся.
- Ответ: `AssignmentSubmission` (как в предыдущем маршруте).
- Для переноса: порядок проверок (404 раньше 400) и коды сохранить. Валидация Laravel по умолчанию даёт 422, а не 400 — править явно. Upsert на уникальном ключе: одновременные сдачи одного студента — гонка, в MySQL надёжнее `INSERT ... ON DUPLICATE KEY UPDATE`. Ветка «fileUrl не трогаем, если файла нет» — явная логика, не потерять. Для файлов в MySQL/Laravel нужен отдельный путь хранения (см. сервис `storage`).

### POST /v1/submissions/:id/grade
- Источник: backend/src/routes/assignments.ts:124
- Доступ: токен + роли TEACHER, ADMIN. Владения (курс этого преподавателя) не проверяется.
- Вход: path `id` (submissionId). JSON-тело: `score` (любое значение; `Math.max(0, Math.min(Number(score) || 0, maxScore))`), `feedback` (string, необязательно; пусто → null).
- Поведение: сдача не найдена — 404 «Сдача не найдена». Оценка ограничивается диапазоном `[0, assignment.maxScore]`, сохраняются `score`, `feedback`, `status: "GRADED"`, `gradedAt: now`; повторная оценка разрешена. Студенту пишется уведомление `Notifications.send(studentId, { type: "ASSIGNMENT_GRADED", title: "Задание проверено: <title>", body: "Оценка: X/Y" + (feedback ? ". Отзыв: <feedback>" : ""), link: "/lessons/<lessonId>" })`; сбой уведомления не влияет на ответ. Нецелый `score` (например 7.5) — ошибка Prisma (поле `Int`), без ответа.
- Таблицы: чтение `AssignmentSubmission` (`findUnique`, `include: { assignment: true }`); запись `AssignmentSubmission` (`update`); запись `Notification` (`create`, в сервисе). Транзакции нет.
- Ответ: `AssignmentSubmission` (обновлённая запись).
- Для переноса: `Number(score) || 0` — `null` и `""` дают 0, `true` даёт 1; перенести именно так или валидировать явно. `Notification.body` — `String?` без ограничения длины в схеме: в MySQL нужен `TEXT`. Статус `status` — свободная строка `VarChar(20)`, не enum.

### GET /v1/me/assignments
- Источник: backend/src/routes/assignments.ts:152
- Доступ: токен. Выборка ограничена курсами, на которые записан текущий пользователь (фильтр `enrollments` в запросе).
- Вход: нет.
- Поведение: возвращает задания курсов, где есть запись студента; в `submissions` — только собственная сдача (0 или 1 элемент). Для преподавателя без записей — пустой массив. Сортировка `createdAt desc`, пагинации нет.
- Таблицы: чтение `Assignment` с фильтром `lesson.module.course.enrollments.some(userId)`, `include: lesson (select id, title)`, `submissions where studentId`. Записи нет.
- Ответ: `[{ id, lessonId, title, description, maxScore, dueDate, createdAt, lesson: { id, title }, submissions: [AssignmentSubmission?] }]`.
- Для переноса: фильтр через три уровня связей (урок → модуль → курс → записи) — JOIN. `submissions` оставить массивом, хотя по смыслу он из одного элемента, иначе ломается контракт.

### DELETE /v1/assignments/:id
- Источник: backend/src/routes/assignments.ts:165
- Доступ: токен + роли TEACHER, ADMIN. Владения не проверяется.
- Вход: path `id` (assignmentId). Тело не читается.
- Поведение: читает все сдачи задания и для каждой со `fileUrl` удаляет файл `submissions/<basename(fileUrl)>` в хранилище, затем `delete` задания (сдачи удаляются каскадом БД). Файлы удаляются до строк БД: при сбое удаления строк файлы уже потеряны. Для несуществующего id `findMany` вернёт `[]`, а `delete` выбросит «record to delete does not exist» — без ответа, 404 не формируется. Успех: `{ ok: true }`.
- Таблицы: чтение `AssignmentSubmission` (`findMany` по `assignmentId`); запись `Assignment` (`delete`), каскад на `assignment_submissions` (`onDelete: Cascade`). Хранилище: удаление ключей. Транзакции нет.
- Ответ: `{ "ok": true }`.
- Для переноса: сделать 404 явным (`findOrFail`). Удалять файлы после коммита транзакции (или job). Ключ восстанавливается из `basename(fileUrl)` — это зависит от раскладки `submissions/<filename>`; при смене схемы ключей удаление промахнётся.

---

## routes/dashboard.ts

### GET /v1/me/dashboard
- Источник: backend/src/routes/dashboard.ts:61
- Доступ: токен. Курсы возвращаются все (без фильтра по записи), запись показывается флагом `enrolled`. Ближайший вебинар — где пользователь ведущий или записан на курс.
- Вход: нет.
- Поведение: собирает три блока: все курсы с прогрессом текущего пользователя (`coursesWithProgress`), рейтинг `Xp.summary`, ближайший вебинар (`startTime >= now`, `teacherId = me` или курс с записью, по `startTime asc`). Блок `stats` (`coursesInProgress`, `avgProgress`) считается по всему списку `courses`, а не по записанным: фильтра по `enrolled` в коде нет. Ошибка любого блока — без ответа (нет `safe`).
- Таблицы: чтение `Course` (`findMany`, `orderBy createdAt desc`, `include: teacher (select fullName), modules (orderBy orderNum asc, lessons orderBy orderNum asc), enrollments where userId`); `LessonProgress` (`findMany` по `userId`, `lessonId in [...]`, `completed: true`, `select lessonId`); через `Xp.summary` — много запросов (см. сервис `Xp`); `Webinar` (`findFirst`, `orderBy startTime asc`, `select id, title, startTime`). Записи нет.
- Ответ: `{ courses: CourseWithProgress[], rating: RatingSummary, upcomingWebinar: { id, title, startAt } | null, stats: { coursesInProgress, avgProgress, xp } }`. `CourseWithProgress` = `{ id, title, teacher (строка — fullName), track (Int 0/1), lessonsCount, progress (0–100), enrolled, lessons: [{ id, title, durationLabel|null, orderNum, completed }] }`. `RatingSummary` — см. `GET /v1/rating/me`.
- Для переноса: самый тяжёлый ответ по запросам. Решить явно: нужны ли в `courses` незаписанные курсы, и что считать в `stats`. Поле `teacher` — строка, не объект, сохранить. Уроки плоским списком по `modules.orderNum`, `lessons.orderNum`.

### GET /v1/me/courses
- Источник: backend/src/routes/dashboard.ts:89
- Доступ: токен. Все курсы (как в `/me/dashboard`), с флагом `enrolled`.
- Вход: нет.
- Поведение: возвращает массив `coursesWithProgress(me)` без статистики. Пагинации нет. Ошибка — без ответа.
- Таблицы: `Course` (findMany с include, см. выше), `LessonProgress` (findMany). Записи нет.
- Ответ: `CourseWithProgress[]` (см. `GET /v1/me/dashboard`).
- Для переноса: та же функция, что и в дашборде; в Laravel выносится в сервис, не в контроллер.

### GET /v1/lessons/:id/note
- Источник: backend/src/routes/dashboard.ts:94
- Доступ: токен. Заметка — только своя (`userId` из токена). Урок не проверяется.
- Вход: path `id` (lessonId).
- Поведение: `findUnique` по `(lessonId, userId)`. Если заметки нет — `content: ""`, без 404.
- Таблицы: чтение `LessonNote` (`lesson_notes`), уникальный ключ `lessonId_userId`. Записи нет.
- Ответ: `{ "content": string }`.
- Для переноса: отсутствие заметки — пустая строка, не 404.

### PUT /v1/lessons/:id/note
- Источник: backend/src/routes/dashboard.ts:101
- Доступ: токен. Заметка — только своя.
- Вход: path `id` (lessonId). JSON-тело: `content` (любой тип). Значение `String(req.body?.content ?? "")`, затем `slice(0, 5000)`. `null` и отсутствие поля дают пустую строку; пустая строка допустима.
- Поведение: `upsert` по `(lessonId, userId)`: при обновлении пишет `content` и `updatedAt: now`, при создании — `lessonId`, `userId`, `content`. Проверки существования урока нет: неизвестный `lessonId` — ошибка внешнего ключа, без ответа. Ошибок валидации (400) нет.
- Таблицы: запись `LessonNote` (`upsert`, `update` + `create`), колонка `content` — `Text`. Транзакции нет.
- Ответ: `{ "content": string, "updatedAt": string (ISO) }`.
- Для переноса: `slice(0, 5000)` в JS считает UTF-16 code units, в PHP `mb_substr` — code points; для эмодзи длина расходится. `String(объект)` даёт «[object Object]» — повторять не нужно, но поведение отметить. `updated_at` задаётся явно (в схеме `@default(now())`, без `@updatedAt`). Уникальность `(lesson_id, user_id)` обязательна.

### GET /v1/me/preferences
- Источник: backend/src/routes/dashboard.ts:112
- Доступ: токен; только свои настройки.
- Вход: нет.
- Поведение: читает пользователя по `id` из токена и отдаёт `nick` (или `""`), `theme` (или `"auto"`), `city` (или `"Москва"`), `widgets` (или `{ wx: 1, st: 1, top: 1, ev: 1 }`). Значения из БД отдаются как есть, без фильтрации ключей `widgets`.
- Таблицы: чтение `User` (`users`): `nick`, `theme`, `city`, `widgets` (JSON, nullable). Записи нет.
- Ответ: `{ nick: string, theme: string, city: string, widgets: object }`.
- Для переноса: `widgets` — колонка JSON (`Json?` в схеме). В MySQL — тип `JSON`; при чтении возвращать объект, а не строку. Фильтрация ключей есть только в PATCH: GET и PATCH могут отдать разные ключи, если в БД лежит «лишнее».

### PATCH /v1/me/preferences
- Источник: backend/src/routes/dashboard.ts:122
- Доступ: токен; только свои настройки.
- Вход: JSON, все поля необязательны. `nick` (любое значение; `String(nick).trim().slice(0, 20) || null`); `theme` (любое значение; вне `["auto", "light", "dark"]` — `"auto"`); `city` (`String(city).slice(0, 60) || "Москва"`); `widgets` (объект; `null` и не-объекты игнорируются; берутся только ключи `wx`, `st`, `top`, `ev`: truthy → 1, иначе 0; отсутствующие → 0). Поле, которого нет в теле, не меняется.
- Поведение: строит `data` только из переданных полей и обновляет пользователя по `id` из токена. Ответ 400 не формируется: значения приводятся или подменяются молча. Важно: `nick: null` и `city: null` сохраняются как строка «null» (`String(null)` = `"null"`, дальше `|| null` не срабатывает), и в рейтинге такой ник будет показан как «null» (`backend/src/services/xp.ts`, `leaderboard`).
- Таблицы: запись `User` (`update` с полями из `data`). Транзакции нет.
- Ответ: `{ nick, theme, city, widgets }` в том же виде, что и GET (после обновления).
- Для переноса: решить, сохранять ли молчаливую подмену. `nick` — `VarChar(20)`, `theme` — `VarChar(10)`, `city` — `VarChar(60)`; в MySQL длины проверяются строго, поэтому нормализация должна быть в коде. `trim()` в JS срезает Unicode-пробелы, PHP `trim()` — только ASCII; для ников возможно расхождение. Этот дефект в переносе не повторять, а отметить в журнале изменений.

### GET /v1/me/quizzes
- Источник: backend/src/routes/dashboard.ts:172 (обёрнут в `safe`, строка 175)
- Доступ: токен. Набор тестов зависит от роли: ADMIN — все курсы; TEACHER — курсы с `teacherId = me`; STUDENT — курсы с записью. Для TEACHER и ADMIN статистика попыток — по всем студентам; `passed` = `null`.
- Вход: нет.
- Поведение: строит каталог тестов (`questionCount`, урок, модуль, курс), затем `groupBy` попыток по `(quizId, studentId, passed)` с `_count`, `_sum.score`, `_max.score`, `_max.submittedAt`, для студента — только его попытки. Сворачивает в JS: `attempts`, `bestScore` (максимум), `avgScore` (`Math.round(sum / attempts)`, `score` в процентах), `lastAttemptAt`, `students` (уникальные студенты), `passed` (для студента — была ли хоть одна сдача с `passed = true`). Сортировка: название курса (`localeCompare`, `"ru"`), `courseId`, порядок модуля, порядок урока, название теста. Ошибка — 500 через `safe`.
- Таблицы: чтение `Quiz` (`findMany` с фильтром `lesson.module.course`, `select` с `_count.questions`, `lesson`, `module`, `course`); `QuizSubmission` (`groupBy` по `[quizId, studentId, passed]`, `where quizId in [...]` и `studentId` для студента; если тестов нет — `groupBy` не вызывается). Записи нет.
- Ответ: `[{ id, title, lessonId, lessonTitle, courseId, courseTitle, questionCount, passingScore, attempts, bestScore: number|null, passed: boolean|null, lastAttemptAt: string|null, avgScore: number|null, students: number }]`.
- Для переноса: `groupBy` с агрегатами — в Laravel `selectRaw` с `COUNT`, `SUM`, `MAX`, `groupBy`. `passed` для студента — «сдавал ли когда-либо», не результат последней попытки. Сортировка с `localeCompare(..., "ru")` выполняется в JS; при переносе в SQL — выбрать collation и сверить порядок, иначе список «переставится».

### GET /v1/me/quiz-attempts
- Источник: backend/src/routes/dashboard.ts:263 (обёрнут в `safe`)
- Доступ: токен; только собственные попытки, для любой роли. Запись на курс не проверяется.
- Вход: query `limit` (необязательно). `Number.parseInt(String(limit ?? ""), 10)`; не число — 50; число — ограничивается диапазоном `[1, 200]`.
- Поведение: последние попытки текущего пользователя, `orderBy [submittedAt desc, id desc]`, `take = limit`. Ошибок валидации нет.
- Таблицы: чтение `QuizSubmission` (`findMany`, `where studentId`, `select` с `quiz` → `lesson` → `module` → `course`). Записи нет.
- Ответ: `[{ id, quizId, quizTitle, lessonId, lessonTitle, courseId, courseTitle, passingScore, score (0–100), passed, submittedAt (ISO) }]`.
- Для переноса: `parseInt` принимает «12abc» как 12 и «1e3» как 1 — повторить через явный разбор или осознанно изменить. Tie-break `id desc` сортирует по UUID как по строке; при `BINARY(16)` в MySQL порядок будет другим при одинаковом `submittedAt`.

### GET /v1/me/quizzes/:id
- Источник: backend/src/routes/dashboard.ts:308 (обёрнут в `safe`)
- Доступ: токен + запись на курс, которому принадлежит тест. Проверка одинакова для всех ролей: TEACHER и ADMIN без записи получат 403, даже на свой курс. При этом `/me/quizzes` показывает им этот тест — расхождение.
- Вход: path `id`. Формат проверяется регэкспом `UUID_RE` (регистронезависимо, версия не важна); не UUID — 404 «Тест не найден».
- Поведение: читает тест с `questions` (без `orderBy`) и урок с модулем и курсом. Нет теста — 404 «Тест не найден»; нет записи на курс — 403 «Тест доступен только записанным на курс». Вопросы отдаются через `publicQuestion`: `{ id, type, prompt, points, payload }`, где `payload` содержит только `options` (`[{ id, text }]`, без `isCorrect`) и `matchingPairs` (через `publicMatchingPairs`: левые и правые id заменяются HMAC-значениями, правые тексты перемешиваются `Math.random`). `correctAnswers`, `caseSensitive`, `isCorrect` наружу не уходят. Для `OPEN_ANSWER` `payload` может быть `{}`.
- Таблицы: чтение `Quiz` (`findUnique`, `include: questions`, `lesson`), `Question` (через include, без сортировки), `Lesson`/`Module`/`Course` (`select`), `Enrollment` (`findUnique` по `userId_courseId`). Записи нет.
- Ответ: `{ id, title, passingScore, lessonId, lessonTitle, courseId, courseTitle, questions: [{ id, type: "SINGLE_CHOICE"|"MULTIPLE_CHOICE"|"MATCHING"|"OPEN_ANSWER", prompt, points, payload: { options?: [{ id, text }], matchingPairs?: [{ leftId, leftText, rightId, rightText }] } }] }`.
- Для переноса: (1) порядок вопросов не задан: в `Question` нет поля порядка, `orderBy` нет — в PostgreSQL порядок не гарантирован; в MySQL нужно явное поле или `ORDER BY id`, это решение надо принять до переноса. (2) Секрет HMAC: `QUIZ_ID_SECRET`, иначе `JWT_SECRET`, иначе захардкоженная строка `"skillup-dev-quiz-secret"` (`services/quizPublic.ts:17`). Без явного секрета в продакшене id предсказуемы. (3) Перемешивание через `Math.random` даёт другой порядок правых частей при каждом просмотре. (4) `type` — enum `QuestionType` в схеме; в MySQL — `ENUM` или `VARCHAR` с проверкой.

---

## routes/events.ts

### GET /v1/events
- Источник: backend/src/routes/events.ts:37
- Доступ: токен (любая роль).
- Вход: нет.
- Поведение: все события по `startAt asc`. Для каждого вызывается `present(id, me)`: заново читает событие, запись текущего пользователя и число записей. `booked = seedCount + count(rsvp)`, `isFull = capacity > 0 && booked >= capacity`, `fillPercent = capacity > 0 ? min(100, round(booked / capacity * 100)) : 0`. Пагинации нет; запросов до трёх на событие, выполняются через `Promise.all`.
- Таблицы: чтение `Event` (`findMany` по `startAt`, и `findUnique` в `present`), `EventRsvp` (`findUnique` по `eventId_userId`, `count` по `eventId`). Записи нет.
- Ответ: `[{ id, title, kind, startAt (ISO), place, capacity, booked, isFull, fillPercent, rsvped }]`.
- Для переноса: N+1. В Laravel — `withCount('rsvps')` и `withExists` с ограничением на текущего пользователя: два запроса вместо 3N. `seedCount` в ответ не отдаётся отдельно, но входит в `booked`.

### POST /v1/events
- Источник: backend/src/routes/events.ts:44
- Доступ: токен + роли TEACHER, ADMIN. У модели `Event` нет автора, поэтому владения не проверяется: любой преподаватель может создать или удалить любое событие.
- Вход: JSON-тело: `title` (обязательно, после `trim` не пусто); `startAt` (обязательно, truthy; `new Date(startAt)` без проверки валидности); `kind` (необязательно; по умолчанию `"лекция"`, `String(kind || ...)`); `place` (необязательно; по умолчанию `"Вебинар"`); `capacity` (`Number(capacity) > 0 ? Number(capacity) : 0`; 0 — без ограничения).
- Поведение: без `title` или `startAt` — 400 «Укажите название и дату события». Создаёт событие и пишет аудит: `Audit.log(me.id, <fullName> или "Пользователь", "Создано событие «<title>»")`; сбой аудита не влияет на ответ. Возвращает представление события. Невалидная дата даёт `Invalid Date` и ошибку Prisma, нецелый `capacity` — ошибку Int; оба случая без ответа.
- Таблицы: запись `Event` (`create`); чтение `User` (`findUnique`, `select fullName`); запись `AuditLog` (в сервисе `Audit`); чтение `Event` и `EventRsvp` в `present`. Транзакции нет.
- Ответ: представление события, как в `GET /v1/events`; при создании `booked = 0`, `rsvped = false`.
- Для переноса: аудит пишется после создания, не в транзакции. Текст действия «Создано событие «…»» — при переносе сохранить, если его читает UI журнала. Валидация даты и `capacity` нужна явно.

### POST /v1/events/:id/rsvp
- Источник: backend/src/routes/events.ts:66
- Доступ: токен (любая роль). Проверки, что событие ещё не прошло, нет.
- Вход: path `id` (eventId). Тело не читается.
- Поведение: событие не найдено — 404 «Событие не найдено». Если запись уже есть — она удаляется (отмена), ответ с `cancelled: true`, проверка вместимости не делается. Иначе при `capacity > 0` считается `seedCount + count(rsvp)`; если `>= capacity` — 409 «Событие заполнено, свободных мест нет». Далее создаётся `EventRsvp` и вызывается `Xp.markToday` (отметка дня активности), ответ с `cancelled: false`. XP за запись (5) не хранится отдельно: `breakdownOf` считает `count(event_rsvps пользователя) * 5`, поэтому отмена убирает эти 5 XP; дневная активность при отмене не откатывается.
- Таблицы: чтение `Event` (`findUnique`); `EventRsvp` (`findUnique` по `eventId_userId`, `count`); запись `EventRsvp` (`delete` или `create`); `ActivityDay` (через `markToday`, только при создании записи). Транзакции нет.
- Ответ: представление события + `cancelled: boolean`.
- Для переноса: проверка вместимости и `create` не атомарны: два параллельных запроса могут превысить `capacity` (блокировки и ограничения в БД нет). Повторный одновременный RSVP одного пользователя даёт нарушение `@@unique([eventId, userId])` и ответ не формируется. В MySQL: транзакция с блокировкой строки события (`SELECT ... FOR UPDATE`). Отмену и запись сделать симметричными по XP.

### DELETE /v1/events/:id
- Источник: backend/src/routes/events.ts:94
- Доступ: токен + роли TEACHER, ADMIN. Владения не проверяется.
- Вход: path `id` (eventId).
- Поведение: событие не найдено — 404 «Событие не найдено». Удаляет событие; записи `EventRsvp` удаляются каскадом (`onDelete: Cascade`). Аудит не пишется, в отличие от создания. Успех — `{ ok: true }`.
- Таблицы: чтение `Event` (`findUnique`); запись `Event` (`delete`); каскад на `event_rsvps`. Транзакции нет.
- Ответ: `{ "ok": true }`.
- Для переноса: асимметрия аудита (создание пишется, удаление нет) — сохранить или исправить осознанно. Каскад через внешний ключ `ON DELETE CASCADE` в InnoDB.

---

## routes/lab.ts

### GET /v1/lab/tasks
- Источник: backend/src/routes/lab.ts:9
- Доступ: токен.
- Вход: нет.
- Поведение: все задания практики по `orderNum asc` с отметками текущего пользователя (`completed`, `completedAt`). Пагинации нет.
- Таблицы: чтение `LabTask` (`findMany`, `orderBy orderNum asc`); `LabCompletion` (`findMany` по `userId`, `select taskId, completedAt`), соединение в JS через `Map`. Записи нет.
- Ответ: `[{ code: string, title: string, hint: string|null, rewardXp: number, completed: boolean, completedAt: string|null }]`.
- Для переноса: `id` в ответе не отдаётся, клиент работает по `code`. Простой запрос; можно заменить на JOIN.

### POST /v1/lab/tasks/:code/complete
- Источник: backend/src/routes/lab.ts:30
- Доступ: токен (любая роль).
- Вход: path `code` (например `pz`, `bg`, `ct`, `mm`). Тело не читается.
- Поведение: задания с таким кодом нет — 404 «Задание не найдено». Если отметка уже есть — `alreadyDone = true`, новая запись не создаётся. Иначе создаётся `LabCompletion` и вызывается `Xp.markToday`. В ответе `rewardXp = task.rewardXp` (0 при повторе), но реальное начисление XP идёт через `breakdownOf` как `count(lab_completions) * XP_LAB`, где `XP_LAB = 25` — константа, а не `task.rewardXp`. В seed всем заданиям задано `rewardXp = 25` (`backend/src/seedReference.ts:35-38`), поэтому расхождения сейчас нет, но в коде оно заложено.
- Таблицы: чтение `LabTask` (`findUnique` по `code`); `LabCompletion` (`findUnique` по `taskId_userId`, `create`); `ActivityDay` (через `markToday`); `breakdownOf` читает `lesson_progress`, `quiz_submissions` (с вопросами), `lab_completions`, `event_rsvps`. Транзакции нет.
- Ответ: `{ ok: true, alreadyDone: boolean, rewardXp: number, xp: XpBreakdown }`, где `XpBreakdown = { lessons, quizzes, lab, events, total, level, levelName, nextLevelXp, toNextLevel }`.
- Для переноса: `rewardXp` в ответе и реальный XP могут разойтись, если поменять `reward_xp` в БД. Гонка: два параллельных запроса — второй получает нарушение `(taskId, userId)`, без ответа; XP не удваивается, потому что считается по строкам.

---

## routes/materials.ts

### GET /v1/lessons/:id/materials
- Источник: backend/src/routes/materials.ts:12
- Доступ: токен. Записи на курс не проверяется: материалы любого урока доступны любому авторизованному пользователю.
- Вход: path `id` (lessonId).
- Поведение: все материалы урока, `createdAt desc`, как есть из БД. Пагинации нет.
- Таблицы: чтение `Material` (`materials`): `findMany` по `lessonId`. Записи нет.
- Ответ: `Material[]` = `[{ id, lessonId, title, fileUrl, mimeType|null, sizeBytes|null, createdAt }]`.
- Для переноса: `fileUrl` — путь `/storage/materials/...`; доступ к файлу через `/storage` см. в сервисе `storage` и в общих замечаниях. Права «любой авторизованный» — решить, сохранять ли.

### POST /v1/lessons/:id/materials
- Источник: backend/src/routes/materials.ts:21
- Доступ: токен + роли TEACHER, ADMIN (строка 24). Владения не проверяется.
- Вход: path `id` (lessonId). `multipart/form-data`: `file` (обязательно, лимит 512 MB, `uploadMaterial`), `title` (строка, необязательно).
- Поведение: без файла — 400 «Файл не загружен». Размер `sizeBytes` берётся из временного файла; файл сохраняется в хранилище по ключу `materials/<filename>`, временный файл удаляется. `title` — `trim` или `file.originalname` (как пришло от клиента). Создаётся `Material` с `fileUrl = storage.publicUrl(key)` и `mimeType` из заголовка клиента. Уведомлений, аудита и XP нет. Для несуществующего урока файл уже сохранён в хранилище, а INSERT падает — без ответа; файл остаётся сиротой.
- Таблицы: запись `Material` (`create`); хранилище — `saveFile`. Транзакции нет.
- Ответ: `Material` (как в GET).
- Для переноса: проверка существования урока до записи файла. Превышение 512 MB: ошибка multer уходит в глобальный обработчик и даёт 500 «Внутренняя ошибка сервера», а не 413 (`err.status` не читается). Если поле называется не `file`, multer вернёт ошибку `LIMIT_UNEXPECTED_FILE`, тоже 500. Тип файла не проверяется: `mimeType` — от клиента.

### DELETE /v1/materials/:id
- Источник: backend/src/routes/materials.ts:50
- Доступ: токен + роли TEACHER, ADMIN. Владения не проверяется.
- Вход: path `id` (materialId).
- Поведение: материала нет — 404 «Материал не найден». Иначе файл удаляется из хранилища по ключу `materials/<basename(fileUrl)>`, затем удаляется строка `Material`. Порядок «сначала файл, потом строка»: при сбое на втором шаге файл потерян, строка осталась. Успех — `{ ok: true }`.
- Таблицы: чтение `Material` (`findUnique`); хранилище — `deleteKey`; запись `Material` (`delete`). Транзакции нет.
- Ответ: `{ "ok": true }`.
- Для переноса: порядок шагов можно сделать безопасным (сначала строка в транзакции, затем файл после коммита). Ключ восстанавливается из `basename(fileUrl)`.

---

## routes/notifications.ts

### GET /v1/me/notifications
- Источник: backend/src/routes/notifications.ts:8
- Доступ: токен; только свои уведомления.
- Вход: нет (query не читается).
- Поведение: последние 50 уведомлений по `createdAt desc` (`take: 50`, фиксировано). Ответ — сырые строки модели.
- Таблицы: чтение `Notification` (`notifications`): `findMany` по `userId`, `orderBy createdAt desc`, `take 50`. В схеме есть индекс `[userId, isRead]`, индекса под сортировку по `createdAt` нет.
- Ответ: `Notification[]` = `[{ id, userId, type, title, body|null, link|null, isRead, createdAt }]`.
- Для переноса: `userId` возвращается клиенту (лишнее поле, но безвредное). В MySQL добавить индекс `(user_id, created_at)`, если объём растёт.

### GET /v1/me/notifications/unread-count
- Источник: backend/src/routes/notifications.ts:18
- Доступ: токен; только свои.
- Вход: нет.
- Поведение: число уведомлений с `isRead = false` для текущего пользователя.
- Таблицы: чтение `Notification` (`count` по `userId`, `isRead = false`), использует индекс `[userId, isRead]`.
- Ответ: `{ "count": number }`.
- Для переноса: простой `COUNT`.

### POST /v1/notifications/:id/read
- Источник: backend/src/routes/notifications.ts:24
- Доступ: токен. Чужое уведомление не меняется (условие `userId` в `where`).
- Вход: path `id` (notificationId). Тело не читается.
- Поведение: `updateMany` по `{ id, userId: me }` ставит `isRead = true`. Ответ `{ ok: true }` всегда: для чужого и несуществующего id тоже (404 не формируется). Невалидный UUID — ошибка БД, без ответа.
- Таблицы: запись `Notification` (`updateMany`). Результат (`count`) не используется.
- Ответ: `{ "ok": true }`.
- Для переноса: сохранить «всегда ok» — это поведение, а не баг. Пустой `updateMany` в Laravel даст тот же результат.

### POST /v1/me/notifications/read-all
- Источник: backend/src/routes/notifications.ts:33
- Доступ: токен; только свои.
- Вход: нет.
- Поведение: `updateMany` по `userId` и `isRead = false` ставит `isRead = true`. Ответ `{ ok: true }`.
- Таблицы: запись `Notification` (`updateMany`), индекс `[userId, isRead]`.
- Ответ: `{ "ok": true }`.
- Для переноса: один `UPDATE ... WHERE user_id = ? AND is_read = 0`.

---

## routes/rating.ts

### GET /v1/rating/me
- Источник: backend/src/routes/rating.ts:9
- Доступ: токен (любая роль). Данные о себе, но в `top` — три лучших студента с именами и `userId`.
- Вход: нет.
- Поведение: возвращает `Xp.summary(me)`: разбивку XP, серию, неделю, достижения, место, число студентов, топ-3 и процент прогресса до следующего уровня. Для TEACHER и ADMIN `myRank = 0` (рейтинг — только по студентам). Самый тяжёлый расчёт в системе: `leaderboard` пересчитывает XP каждого студента.
- Таблицы: см. сервис `Xp` (ниже). Чтение: `LessonProgress`, `QuizSubmission` (с вопросами и `points`), `LabCompletion`, `EventRsvp`, `ActivityDay`, `Enrollment`, `LabTask`, `User` (только `role = STUDENT`), плюс `breakdownOf` для каждого студента. Записи нет.
- Ответ: `{ xp: XpBreakdown, streak: number, week: boolean[7], achievements: [{ code, title, description, unlocked }], myRank: number, totalStudents: number, top: [{ userId, name, xp, levelName, isMe, rank }], levelProgressPercent: number }`. `week` — 7 значений от 6 дней назад до сегодня.
- Для переноса: O(N) запросов на каждый вызов (4 запроса на каждого студента в `breakdownOf`), плюс отдельные запросы `achievementsOf` и `streakOf` для текущего пользователя. Решить, кэшировать ли XP или хранить агрегат. Результат зависит от часового пояса сервера (см. сервис `Xp`).

### GET /v1/rating
- Источник: backend/src/routes/rating.ts:14
- Доступ: токен (любая роль). Список всех студентов виден любому авторизованному пользователю.
- Вход: нет (пагинации и фильтров нет).
- Поведение: `Xp.leaderboard(me)`: все пользователи с `role = STUDENT`, имя — `nick.trim()` или `fullName`, сортировка по `xp desc`, затем по имени (`localeCompare`, `"ru"`). `rank = индекс + 1`, поэтому при равном XP места разные. `myRank` — место текущего пользователя или 0.
- Таблицы: чтение `User` (`findMany` по `role = STUDENT`, `select id, nick, fullName`), затем `breakdownOf` для каждого студента. Записи нет.
- Ответ: `{ rows: [{ userId: string, name: string, xp: number, levelName: string, isMe: boolean, rank: number }], myRank: number }`.
- Для переноса: раскрывает `userId` и полное имя (`fullName`) всех студентов, если ник не задан. Решить, сохранять ли (персональные данные). Нет пагинации. Порядок по имени зависит от правил сортировки.

### POST /v1/me/activity
- Источник: backend/src/routes/rating.ts:20
- Доступ: токен (любая роль).
- Вход: нет.
- Поведение: `Xp.markToday(me)` ставит отметку дня (upsert по `userId_day`, `update: {}`), затем `streakOf` считает серию; ответ `{ streak }`. Повторный вызов в тот же день ничего не меняет.
- Таблицы: запись `ActivityDay` (`upsert`), чтение `ActivityDay` (`findMany`, `select day`, `orderBy day desc`, `take 400`). Транзакции нет.
- Ответ: `{ "streak": number }`.
- Для переноса: день вычисляется через локальные `getFullYear/getMonth/getDate` процесса, а ключ — UTC-строка; в PHP/Laravel задать одну таймзону приложения и тот же способ вычисления. `take 400` — серия не может быть длиннее 400 дней.

---

## Сквозные замечания для переноса

1. **Поведение при ошибке.** В Express 4 исключение в обычном `async`-обработчике даёт запрос без ответа. Laravel по умолчанию отвечает JSON 500 — это изменение поведения, его стоит зафиксировать как улучшение. Маршруты с `safe` (`dashboard.ts`, 3 шт.) уже отвечают 500 JSON.
2. **Коды ошибок.** Используются 400, 401, 403, 404, 409 и 500. Валидация Laravel по умолчанию даёт 422 — при переносе сохранить 400 там, где код отдаёт 400. Тексты сообщений на русском — их надо перенести дословно, если фронтенд их показывает.
3. **Загрузка файлов.** Временная папка `storage/tmp` (`middleware/upload.ts:5`). Временный файл не удаляется, если обработчик вернулся раньше (`submit`: 404 задания). Ошибки multer уходят в 500, а не в 413. Тип файла не проверяется, `mimeType` приходит от клиента. Замена сдачи не удаляет старый файл. Удаление задания и материала удаляет файл до строки БД.
4. **Раздача файлов `/storage`.** В `app.ts:26-42` путь `/storage` защищён токеном, но статическая раздача (`express.static`) подключена только для `/certificates/` и `/certs/` (строка 31). Для путей `/storage/materials/...` и `/storage/submissions/...` после проверки токена запрос передаётся дальше по стеку, и по коду в `backend/src` файл не отдаётся (ожидается 404). Не проверено запуском; раздача через веб-сервер вне `backend/src` в охват не входила и не смотрелась. Токен в заголовке `Authorization` браузер не шлёт для обычной ссылки, поэтому скачивание из браузера по `fileUrl` тоже проблема.
5. **Права доступа.** Проверки владения (курс, событие, сдача) нет для TEACHER/ADMIN в маршрутах 2, 3, 6, 8, 19, 21, 25, 26. Студенты: сдача без записи на курс (5), материалы (24) и задания (1) урока доступны без записи, `/me/dashboard` и `/me/courses` возвращают все курсы, `/rating` раскрывает всех студентов. Решить по каждому маршруту, что сохранить.
6. **Гонки.** Вместимость события (`rsvp`, 20), повторная отметка практики (23), повторная сдача (5), одновременная запись заметки (12). В MySQL для каждой — транзакция или уникальный ключ с `ON DUPLICATE KEY`.
7. **N+1 и тяжёлые агрегаты.** `Xp.leaderboard` вызывается из `/me/dashboard`, `/rating/me`, `/rating`; `GET /events` делает до 3 запросов на событие. Перед переносом решить, как считать XP (вычислять на лету или хранить агрегат).
8. **Часовой пояс.** Дата активности (`ActivityDay`) и серия зависят от TZ процесса Node. В Laravel задать явную таймзону и проверить совпадение дня на границе суток.
9. **Нормализация строк.** `trim`, `slice`, `String()`, `Number()`, `parseInt` и `localeCompare` ведут себя иначе, чем в PHP/MySQL (UTF-16 против code points, Unicode-пробелы, правила сортировки). Список мест, где это важно: PATCH `preferences` (nick, city), PUT `note` (5000 символов), GET `quizzes` (сортировка), GET `rating` (сортировка), GET `quiz-attempts` (`limit`).
10. **Типы данных.** JSON-колонки: `users.widgets`, `questions.payload`, `quiz_submissions.answers_payload` (не в охвате, но `payload` читается здесь). UUID: `@db.Uuid` во всех таблицах (в MySQL — `BINARY(16)` или `CHAR(36)`; порядок `id desc` меняется). Строковые «enum»: `assignment_submissions.status`, `events.kind`, `events.place`, `users.theme`, `notifications.type` — в коде это `String`, а не enum, так что значения не ограничены БД.
11. **Аудит.** `audit_logs` пишется только из `POST /v1/events`. Остальные изменения в этих маршрутах аудита не имеют (удаления, оценки, материалы).
12. **Что не удалось проверить по коду.** (а) Точный текст ошибки Prisma на невалидный UUID и на нецелый `Int` — выведено из схемы, не запускалось. (б) Ожидает ли фронтенд `null` в `GET /assignments/:id/my-submission` — фронтенд не смотрел. (в) Намеренно ли `stats` дашборда считает все курсы — в коде фильтра нет, решение за автором. (г) Раздача `/storage` через веб-сервер вне `backend/src` — не проверялась.

---

## Сервисы, используемые маршрутами

### middleware/auth.ts (все маршруты)
- `authenticateToken` (строка 10): Bearer-токен из `Authorization`, `jwt.verify` с `JWT_SECRET` без явного списка алгоритмов, роль читается из БД на каждый запрос (`req.user = { id, role }`). Ответы: 401 «Доступ запрещен: токен отсутствует», 403 «Недействительный токен», 403 «Пользователь не найден».
- `requireRole` (строка 34): 403 «Недостаточно прав доступа». Используется в маршрутах 2, 3, 6, 8, 19, 21, 25, 26.
- `verify2FAStep` в этих маршрутах не используется.

### middleware/safe.ts
- `safe(handler)` (строка 8): ловит отклонённый промис и передаёт в `next(err)`, то есть в глобальный обработчик (500 JSON). Используется только в трёх маршрутах `dashboard.ts`: `/me/quizzes`, `/me/quiz-attempts`, `/me/quizzes/:id`.

### services/notifications.ts (класс `Notifications`)
- `send(userId, n)` (строка 12): создаёт одну запись `Notification`; ошибка логируется (`console.error`) и поглощается. Вызов: `assignments.ts:141` (`ASSIGNMENT_GRADED`).
- `sendCourse(courseId, n, excludeUserId?)` (строка 23): читает `Enrollment` по `courseId` (`select userId`), при пустом списке выходит, иначе `createMany` всем записанным. Ошибка поглощается. Вызов: `assignments.ts:41` (`ASSIGNMENT_NEW`), без `excludeUserId`.
- Уведомления пишутся синхронно внутри запроса, без очереди, push или e-mail. Тип — свободная строка.

### services/xp.ts (объект `Xp`, строка 196)
- Веса (строки 5-8): урок — 10 XP за каждую запись `lesson_progress` с `completed = true`; тест — за каждую попытку (не только сдачу) `round(score / 100 * сумма points текущих вопросов) * 4`; практика — `count(lab_completions) * 25` (константа, а не `task.rewardXp`); событие — `count(event_rsvps) * 5`. XP не хранится, пересчитывается на каждый запрос, поэтому изменение `points` вопроса меняет XP задним числом.
- Уровень: `min(5, floor(sqrt(total / 40)))`, имена из `LEVELS` (строка 11). `nextLevelXp = 40 * (level + 1)^2`, `toNextLevel = max(0, nextLevelXp - total)`.
- `breakdownOf(userId)` (строка 58): четыре запроса параллельно; вызывается из `lab.ts:44`, `rating.ts` (через `summary`/`leaderboard`), `dashboard.ts` (через `summary`).
- `markToday(userId)` (строка 95): `upsert` в `activity_days` с ключом `userId_day`, `day` — UTC-полночь локальной календарной даты процесса. Возвращает `streakOf`. Вызов: `events.ts:89` (при создании RSVP), `lab.ts:41` (при новой отметке), `rating.ts:21` (`/me/activity`).
- `streakOf(userId)` (строка 106): берёт до 400 последних дней, считает подряд от сегодня (если сегодня пусто — от вчера).
- `weekOf(userId)` (строка 126): 7 булевых значений за последние 7 дней, без ограничения выборки.
- `achievementsOf(userId)` (строка 135): семь достижений, вычисляются на лету: `first_lesson` (урок пройден), `perfect_test` (сданный тест с `score >= 100`), `practitioner` (практика 2+), `lab_master` (вся практика), `graduate` (`enrollment.completed`), `on_streak` (серия 3+), `activist` (запись на событие).
- `leaderboard(viewerId)` (строка 157): все студенты (`role = STUDENT`), XP каждого через `breakdownOf`, имя — `nick.trim()` или `fullName`, сортировка `xp desc`, затем `localeCompare(..., "ru")`.
- `summary(userId)` (строка 178): собирает `xp`, `streak`, `week`, `achievements`, `myRank`, `totalStudents`, `top` (3), `levelProgressPercent`.
- Дата дня (строки 45-55): `dayStart` берёт локальные `getFullYear/getMonth/getDate`, `dayKey` — UTC-строку. Работает при одной TZ процесса; при смене TZ серия может сместиться.

### services/quizPublic.ts
- `secret()` (строка 17): `QUIZ_ID_SECRET`, затем `JWT_SECRET`, затем `"skillup-dev-quiz-secret"`.
- `opaqueId(questionId, side, id)` (строка 19): `"l"` или `"r"` плюс первые 16 hex-символов HMAC-SHA256 от `questionId:side:id`.
- `publicMatchingPairs(questionId, pairs, random = Math.random)` (строка 24): левые части на местах, правые тексты перемешиваются Фишером — Йетсом с `Math.random`. Вызов: `dashboard.ts:165` (`/me/quizzes/:id`); также `routes/api.ts:109` (вне охвата).
- `resolveMatchingAnswers(questions, answers)` (строка 39): обратный перевод opaque id при сдаче теста; неизвестный id заменяется на `__invalid__`. Не вызывается из маршрутов этого файла: только из `routes/api.ts:228` (сдача теста, вне охвата).

### middleware/upload.ts
- `TMP_DIR = <cwd>/storage/tmp`, создаётся при импорте (строка 5-6).
- `tempStorage` (строка 8): имя файла `${Date.now()}-${originalname с заменой [^a-zA-Z0-9._-] на "_"}`.
- `makeTempUploader(maxBytes)` (строка 17), экземпляры: `uploadMaterial` (512 MB, строка 23, для `materials.ts`), `uploadSubmission` (128 MB, строка 24, для `assignments.ts`). Остальные (`uploadTemp`, `uploadVtt`, `uploadRecording`) вне охвата.
- `getUploadedFile(req)` (строка 29): возвращает `req.file`.
- Проверок MIME и расширения нет. Временные файлы удаляются только в успешной ветке маршрута.

### services/storage.ts
- Интерфейс `StorageDriver` (строка 4): `saveBuffer`, `saveFile`, `saveDirectory`, `deleteKey`, `deletePrefix`, `publicUrl`. В охвате используются `saveFile`, `deleteKey`, `publicUrl`.
- Выбор драйвера (строка 127): `STORAGE_DRIVER === "s3"` — `S3Driver`, иначе `LocalDriver`.
- `LocalDriver` (строка 16): `saveFile` копирует файл в `<cwd>/storage/<key>` (`contentType` игнорируется); `deleteKey` удаляет, если файл есть (ошибки нет); `publicUrl(key)` = `/storage/<key>`.
- `S3Driver` (строка 64): `PutObject` с `ContentType`; `DeleteObject`; `publicUrl` = `S3_PUBLIC_URL` или `S3_ENDPOINT/<bucket>` + `/<key>`.
- Вызовы из маршрутов: `saveFile` в `materials.ts:32` и `assignments.ts:97`; `deleteKey` в `materials.ts:57` и `assignments.ts:172`; `publicUrl` в `materials.ts:40` и `assignments.ts:99`.
- Раздача `/storage` — см. общие замечания, пункт 4.

### services/audit.ts (класс `Audit`)
- `log(userId, actor, action)` (строка 5): создаёт `AuditLog`, ошибка логируется и поглощается. Вызов: `events.ts:61` (только при создании события). `recent()` в охвате не используется.

### prisma (`backend/src/prisma.ts`)
- Экземпляр клиента, через который работают все маршруты. Сам файл в этой инвентаризации не читался.
