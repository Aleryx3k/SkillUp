# Инвентаризация маршрутов: ядро API (api, auth, admin)

- Дата чтения: 2026-10-15. Метод: только чтение кода. Серверы и тесты не запускались, другие файлы не менялись.
- Охват: 35 маршрутов. `backend/src/routes/api.ts` (22), `backend/src/routes/auth.ts` (8), `backend/src/routes/admin.ts` (5).
- Префиксы (`backend/src/app.ts:44`, `:54`, `:55`): `authRouter` монтируется на `/v1/auth`, `adminRouter` на `/v1/admin`, `apiRouter` на `/v1`. Пути ниже полные.
- Обозначения: «токен» означает `authenticateToken` (`backend/src/middleware/auth.ts:10-32`), «роль» означает `requireRole([...])` (`backend/src/middleware/auth.ts:34-41`), «по коду» означает вывод из чтения кода без проверки запуском.
- Сквозные замечания и сервисы описаны после маршрутов, раздел сервисов стоит в конце файла.

## Оглавление

| № | Метод | Путь | Источник |
|---|---|---|---|
| 1 | GET | /v1/courses | backend/src/routes/api.ts:16 |
| 2 | GET | /v1/courses/:id | backend/src/routes/api.ts:28 |
| 3 | POST | /v1/courses | backend/src/routes/api.ts:42 |
| 4 | POST | /v1/courses/:id/modules | backend/src/routes/api.ts:52 |
| 5 | POST | /v1/modules/:id/lessons | backend/src/routes/api.ts:60 |
| 6 | POST | /v1/courses/:id/enroll | backend/src/routes/api.ts:68 |
| 7 | GET | /v1/me/enrollments | backend/src/routes/api.ts:77 |
| 8 | GET | /v1/lessons/:id | backend/src/routes/api.ts:92 |
| 9 | POST | /v1/lessons/:id/complete | backend/src/routes/api.ts:125 |
| 10 | POST | /v1/lessons/:id/quizzes | backend/src/routes/api.ts:172 |
| 11 | POST | /v1/quizzes/:id/submit | backend/src/routes/api.ts:202 |
| 12 | GET | /v1/analytics/course/:id | backend/src/routes/api.ts:243 |
| 13 | GET | /v1/forum/:courseId | backend/src/routes/api.ts:265 |
| 14 | POST | /v1/forum/:courseId | backend/src/routes/api.ts:289 |
| 15 | POST | /v1/forum/thread/:threadId/posts | backend/src/routes/api.ts:303 |
| 16 | POST | /v1/forum/thread/:threadId/resolve | backend/src/routes/api.ts:312 |
| 17 | POST | /v1/courses/:id/certificate | backend/src/routes/api.ts:329 |
| 18 | GET | /v1/certificates | backend/src/routes/api.ts:356 |
| 19 | GET | /v1/certificates/verify/:code | backend/src/routes/api.ts:364 |
| 20 | GET | /v1/videos/key/:lessonId | backend/src/routes/api.ts:373 |
| 21 | GET | /v1/schedule | backend/src/routes/api.ts:407 |
| 22 | GET | /v1/analytics/overview | backend/src/routes/api.ts:422 |
| 23 | POST | /v1/auth/register | backend/src/routes/auth.ts:18 |
| 24 | POST | /v1/auth/login | backend/src/routes/auth.ts:38 |
| 25 | POST | /v1/auth/2fa/verify-login | backend/src/routes/auth.ts:62 |
| 26 | GET | /v1/auth/me | backend/src/routes/auth.ts:88 |
| 27 | PATCH | /v1/auth/me | backend/src/routes/auth.ts:96 |
| 28 | POST | /v1/auth/change-password | backend/src/routes/auth.ts:109 |
| 29 | POST | /v1/auth/2fa/setup | backend/src/routes/auth.ts:126 |
| 30 | POST | /v1/auth/2fa/enable | backend/src/routes/auth.ts:137 |
| 31 | GET | /v1/admin/users | backend/src/routes/admin.ts:35 |
| 32 | POST | /v1/admin/users | backend/src/routes/admin.ts:44 |
| 33 | PATCH | /v1/admin/users/:id/role | backend/src/routes/admin.ts:72 |
| 34 | PATCH | /v1/admin/users/:id/2fa | backend/src/routes/admin.ts:90 |
| 35 | GET | /v1/admin/audit | backend/src/routes/admin.ts:101 |

---

## Маршруты: routes/api.ts (22)

### GET /v1/courses
- Источник: backend/src/routes/api.ts:16
- Доступ: токен, любая роль. Проверки владения и записи нет.
- Вход: нет. Path, query и тело не читаются, пагинации нет.
- Поведение: возвращает все курсы каталога. Бизнес-ошибок нет. Без токена 401, при неверном токене 403 (middleware).
- Таблицы: `Course` findMany. Include: `teacher` (select id, fullName), `modules` (orderBy orderNum asc), у модулей `lessons` (orderBy orderNum asc), `_count.enrollments`. Порядок курсов: createdAt desc. Записи нет.
- Ответ: массив Course `{id, title, description, teacherId, track, createdAt, teacher: {id, fullName}, modules: [{id, courseId, title, orderNum, lessons: [Lesson]}], _count: {enrollments}}`. Lesson отдаётся целиком: id, moduleId, title, content, videoS3Key, hlsPlaylistUrl, subtitlesVttUrl, videoUrl, videoStatus, videoError, orderNum, durationLabel.
- Для переноса: тело урока и служебные ссылки на видео (`videoS3Key`, `hlsPlaylistUrl`, `videoUrl`) получает любой авторизованный пользователь, даже без записи на курс (по коду). `_count` заменяется COUNT-подзапросом. Сортировка уроков и модулей задаётся явно в ORDER BY.

### GET /v1/courses/:id
- Источник: backend/src/routes/api.ts:28
- Доступ: токен, любая роль. Запись на курс не нужна. Поле `enrollments` фильтруется по текущему пользователю.
- Вход: path `id` (courseId, строка UUID; формат не проверяется). Query и тело не используются.
- Поведение: курс не найден: 404 `{"error":"Курс не найден"}`. Иначе 200 с курсом. Невалидный UUID вызывает ошибку Prisma, ответа нет (по коду, см. сквозное замечание 1).
- Таблицы: `Course` findUnique(id). Include: `teacher` (select id, fullName, email), `modules` (orderBy orderNum asc), у модулей `lessons` (orderBy orderNum asc) с `quizzes` (все поля, без вопросов), `webinars` (orderBy startTime asc, все поля), `enrollments` (where userId = текущий). Записи нет.
- Ответ: Course + `teacher: {id, fullName, email}`, `modules: [{..., lessons: [{...Lesson, quizzes: [Quiz]}]}]`, `webinars: [Webinar]`, `enrollments: [Enrollment]` (0 или 1 элемент).
- Для переноса: email преподавателя виден любому авторизованному пользователю (по коду). Вебинары отдают все поля, включая `roomName` и `recordingS3Key`. Сортировка уроков и вебинаров обязательна.

### POST /v1/courses
- Источник: backend/src/routes/api.ts:42
- Доступ: токен и роль TEACHER или ADMIN (403 при другой роли). Владелец курса: `teacherId` = текущий пользователь.
- Вход: тело. `title` (string, обязателен по схеме, в коде не проверяется), `description` (string, необязательно), `track` (number или string: `Number(track) === 1` даёт 1, иначе 0). Файлов нет.
- Поведение: создаёт курс. Пустой `title` даёт ошибку Prisma и ответа нет (по коду). После создания читает ФИО автора (fallback «Преподаватель») и пишет аудит: actor = ФИО, action = `Курс «{title}» опубликован`. Поля статуса публикации в модели нет, курс сразу виден всем. Ответ 200.
- Таблицы: `Course` create. `User` findUnique(id), select fullName. `AuditLog` create через `Audit.log`. Транзакции нет: если аудит не записан, курс остаётся (ошибка аудита глотается, `backend/src/services/audit.ts:8-11`).
- Ответ: Course `{id, title, description, teacherId, track, createdAt}`.
- Для переноса: `track` — Int (0 программирование, 1 дизайн, схема `Course.track`). `description` — `String?` без указания типа, в MySQL потребуется TEXT. Слово «опубликован» в аудите не соответствует модели (статуса нет).

### POST /v1/courses/:id/modules
- Источник: backend/src/routes/api.ts:52
- Доступ: роль TEACHER или ADMIN. Владение курсом НЕ проверяется: любой преподаватель может добавить модуль в чужой курс (по коду).
- Вход: path `id` (courseId). Тело: `title` (string, в коде не проверяется), `orderNum` (number; falsy заменяется на 1).
- Поведение: создаёт модуль. Курса не существует: ошибка FK, ответа нет (по коду). Аудита и XP нет.
- Таблицы: `Module` create (courseId, title, orderNum).
- Ответ: Module `{id, courseId, title, orderNum}`.
- Для переноса: нет проверки существования курса и владения. Нужен явный 404 и правило «владелец или ADMIN».

### POST /v1/modules/:id/lessons
- Источник: backend/src/routes/api.ts:60
- Доступ: роль TEACHER или ADMIN. Владение курсом (через модуль) НЕ проверяется.
- Вход: path `id` (moduleId). Тело: `title` (string), `content` (string, необязательно, текст урока), `orderNum` (number; falsy заменяется на 1). Видео и материалы загружаются отдельными маршрутами.
- Поведение: создаёт урок. Модуля не существует: ошибка FK, ответа нет (по коду). Аудита нет.
- Таблицы: `Lesson` create (moduleId, title, content, orderNum). По умолчанию `videoStatus = NONE`.
- Ответ: Lesson (все скалярные поля, включая `videoStatus: "NONE"`, `videoS3Key: null`).
- Для переноса: `content` — `String?` без `@db.Text`. В MySQL нужен TEXT или LONGTEXT.

### POST /v1/courses/:id/enroll
- Источник: backend/src/routes/api.ts:68
- Доступ: токен, любая роль, включая TEACHER и ADMIN. Оплаты, лимита мест и проверки публикации нет.
- Вход: path `id` (courseId). Тело не читается.
- Поведение: идемпотентная запись через upsert по ключу `userId_courseId`. Если запись есть, возвращается она без изменений. Курса не существует: ошибка FK, ответа нет (по коду). Аудита нет.
- Таблицы: `Enrollment` upsert (where userId_courseId, update: {}, create: userId, courseId). По умолчанию `progress = 0`, `completed = false`.
- Ответ: Enrollment `{id, userId, courseId, progress, completed, enrolledAt}`.
- Для переноса: upsert в Prisma выполняется как SELECT, затем INSERT или UPDATE. При гонке двух запросов уникальный ключ даёт P2002 и ответа нет (по коду). В MySQL: `INSERT IGNORE` или `ON DUPLICATE KEY` с последующим SELECT.

### GET /v1/me/enrollments
- Источник: backend/src/routes/api.ts:77
- Доступ: токен. Только собственные записи (`userId` = текущий).
- Вход: нет.
- Поведение: возвращает все записи пользователя. Пагинации и сортировки нет: ни записи, ни модули, ни уроки не отсортированы.
- Таблицы: `Enrollment` findMany(where userId). Include: `course` с `teacher` (select fullName), `modules` с `lessons` (все, без orderBy). Записи нет.
- Ответ: `[Enrollment + course: {...Course, teacher: {fullName}, modules: [{...Module, lessons: [Lesson]}]}]`.
- Для переноса: порядок модулей и уроков здесь не задан, в отличие от `GET /v1/courses/:id`. Ответ тяжёлый: полный `content` всех уроков всех курсов пользователя.

### GET /v1/lessons/:id
- Источник: backend/src/routes/api.ts:92
- Доступ: токен, любая роль. Проверки записи на курс НЕТ: любой авторизованный видит содержимое урока и вопросы (по коду).
- Вход: path `id` (lessonId).
- Поведение: урок не найден: 404 `{"error":"Урок не найден"}`. Вопросы санитизируются: из `payload` удаляются `correctAnswers` и `caseSensitive`. `options` сводятся к `{id, text}`, без `isCorrect`. `matchingPairs` заменяются результатом `publicMatchingPairs` (`backend/src/services/quizPublic.ts`): левые части сохраняют порядок, `leftId` и `rightId` становятся непрозрачными HMAC-идентификаторами, правые части перемешиваются `Math.random` при каждом запросе. У OPEN_ANSWER в ответе остаётся пустой payload.
- Таблицы: `Lesson` findUnique(id). Include: `quizzes` с `questions` (без orderBy), `module` с `course` (все поля). Записи нет.
- Ответ: Lesson + `module: {...Module, course: {...Course}}` + `quizzes: [{...Quiz, questions: [{id, quizId, type, prompt, points, payload: sanitized}]}]`. Санитизированный payload: `{options?: [{id, text}], matchingPairs?: [{leftId, leftText, rightId, rightText}]}` с непрозрачными id.
- Для переноса: правильные ответы хранятся в `Question.payload` (Json), а санитизация делается только в коде приложения. HMAC-ключ берётся из `QUIZ_ID_SECRET`, затем `JWT_SECRET`, затем строки `skillup-dev-quiz-secret` (`backend/src/services/quizPublic.ts:17`). Если переменные не заданы, непрозрачность держится на известной строке. `Math.random` не криптостойкий. Порядок `quizzes` и `questions` не задан.

### POST /v1/lessons/:id/complete
- Источник: backend/src/routes/api.ts:125
- Доступ: токен, любая роль. Проверки записи на курс НЕТ.
- Вход: path `id` (lessonId). Тело не читается.
- Поведение: шаг 1: upsert `LessonProgress` (userId, lessonId) с `completed = true` и `updatedAt = now`. Шаг 2: `Xp.markToday` (ошибка глотается). Шаг 3, если урок найден: считается доля пройденных уроков среди всех уроков модулей курса, `progress = round(done / total * 100)`. Затем `Enrollment.updateMany(userId, courseId)` ставит `progress` и `completed = progress >= 100`. Если записи нет, `updateMany` ничего не меняет. Шаг 4: если `progress >= 100` и `wasComplete` не `true` (в том числе когда записи нет и `wasComplete = undefined`), пишется аудит: actor = ФИО пользователя (fallback «Студент»), action = `Завершён курс «{title}»`. Ответ `{ok: true}`. Урок не найден: шаг 1 падает на FK, ответа нет (по коду).
- Таблицы: `LessonProgress` upsert. `ActivityDay` upsert и выборка (внутри `Xp.markToday`). `Lesson` findUnique(id) с `module`. `Lesson` findMany(where module.courseId). `LessonProgress` count(where userId, completed, lessonId in). `Enrollment` findFirst(userId, courseId), select completed. `Enrollment` updateMany. `Course` findUnique (select title) и `User` findUnique (select fullName) параллельно через Promise.all. `AuditLog` create. Транзакции нет.
- Ответ: `{"ok": true}`.
- Для переноса: (а) XP за уроки считается по `LessonProgress` без проверки записи (`backend/src/services/xp.ts:60`), поэтому уроки чужих курсов приносят XP без записи. (б) `wasComplete` читается до `updateMany` без блокировки: при параллельных запросах возможна двойная запись в журнал. (в) Аудит «Завершён курс» срабатывает и без записи на курс, потому что `wasComplete` равен undefined. (г) Пересчёт прогресса нужно делать в транзакции или с блокировкой строки.

### POST /v1/lessons/:id/quizzes
- Источник: backend/src/routes/api.ts:172
- Доступ: роль TEACHER или ADMIN. Владение курсом не проверяется.
- Вход: path `id` (lessonId). Тело: `title` (string, обязателен по схеме), `passingScore` (number; falsy заменяется на 70, то есть 0 превращается в 70), `questions` (массив; не массив превращается в []). У каждого вопроса: `type` (обязателен, одно из значений enum QuestionType: SINGLE_CHOICE, MULTIPLE_CHOICE, MATCHING, OPEN_ANSWER), `prompt` (string), `points` (number; falsy заменяется на 1), `payload` (object; по умолчанию `{}`).
- Поведение: сначала проверяется `type` у всех вопросов. Неизвестный или пустой тип даёт 400 `{"error":"Неизвестный тип вопроса: <type>"}`, запись не делается. Затем создаётся Quiz с вложенными Question. Структура `payload` (options, matchingPairs, correctAnswers) не валидируется. Урока не существует: ошибка FK, ответа нет (по коду). Аудита нет.
- Таблицы: `Quiz` create с вложенным `questions.create`. Вложенная запись Prisma выполняется в одной транзакции. Include: `questions`.
- Ответ: Quiz `{id, lessonId, title, passingScore, questions: [Question {id, quizId, type, prompt, points, payload}]}`. Payload в ответе не санитизирован: автор видит правильные ответы.
- Для переноса: enum `QuestionType` превращается в ENUM или VARCHAR с проверкой. `payload` — JSON. Структуру payload нужно валидировать (в PHP это FormRequest).

### POST /v1/quizzes/:id/submit
- Источник: backend/src/routes/api.ts:202
- Доступ: токен, любая роль. Нужна запись на курс урока квиза, иначе 403 `{"error":"Запишитесь на курс, чтобы пройти тест"}`. Обёрнут в `safe` (`backend/src/middleware/safe.ts`): ошибка уходит в общий обработчик и даёт 500 JSON.
- Вход: path `id` (quizId). Тело: `answers` (object, не массив; иначе 400 `{"error":"Передайте ответы в поле answers"}`). Формат: `{"<questionId>": {questionId?, selectedOptionIds?: string[], matchingAnswers?: [{leftId, rightId}], textAnswer?: string}}`. Ключи и типы значений не проверяются.
- Поведение: квиз не найден: 404 `{"error":"Тест не найден"}`. Непрозрачные id сопоставлений возвращаются к исходным через `resolveMatchingAnswers`. Неизвестный id становится `__invalid__` и засчитывается как неверный. `QuizEngine.evaluateSubmission` начисляет баллы. SINGLE_CHOICE и MULTIPLE_CHOICE: точное совпадение множеств id, частичных баллов нет. MATCHING: длины равны и каждая верная пара найдена. OPEN_ANSWER: сравнение с `correctAnswers` после trim, без учёта регистра, если нет `caseSensitive`. `percentage = round(earned / max * 100)`, где max = сумма `points` всех вопросов (0, если вопросов нет). `passed = percentage >= passingScore`. Попытка сохраняется, лимита попыток нет. XP здесь не начисляется: баллы XP считаются при чтении (`backend/src/services/xp.ts`). Аудита нет.
- Таблицы: `Quiz` findUnique(id). Include: `questions`, `lesson` с `module`. `Enrollment` findFirst(userId, courseId), select id. `QuizSubmission` create (quizId, studentId, score = percentage, passed, answersPayload = ответы после resolve). Транзакции нет.
- Ответ: `{totalEarnedPoints, maxPossiblePoints, percentage, detailedResults: [{questionId, isCorrect, points}], passed, submissionId, passingScore}`.
- Для переноса: `answersPayload` сохраняет ответы как пришли: ключи не сверяются с вопросами квиза, размер ограничен только `express.json` (10 MB). Логику QuizEngine переносить точно: сравнение множеств через сортировку, trim и lower-case для OPEN_ANSWER. `Math.round` совпадает с PHP `round()` для неотрицательных чисел. Лимита попыток нет.

### GET /v1/analytics/course/:id
- Источник: backend/src/routes/api.ts:243
- Доступ: роль TEACHER или ADMIN. Владение курсом НЕ проверяется: преподаватель видит статистику любого курса. Для сравнения, `GET /v1/analytics/overview` фильтрует по `teacherId` для TEACHER.
- Вход: path `id` (courseId). Query и тело не используются.
- Поведение: всегда 200. Для пустого курса все значения нулевые. `avgScore` = среднее `score` по всем попыткам всех квизов курса (`sum / max(n, 1)`, затем `Math.round`). `completionRate = round(completed / students * 100)`, 0 при отсутствии студентов.
- Таблицы: `Enrollment` findMany(where courseId). Include: `user` (select id, fullName, email). `Quiz` findMany(where lesson.module.courseId). Include: `submissions` (все поля попыток, включая answersPayload). Агрегация в памяти, транзакции нет.
- Ответ: `{students, completed, completionRate, avgScore, enrollments: [Enrollment + user: {id, fullName, email}]}`.
- Для переноса: email всех студентов курса получает любой преподаватель или администратор (персональные данные, по коду). Агрегаты лучше считать SQL (COUNT, AVG, GROUP BY), а не загружать все попытки целиком.

### GET /v1/forum/:courseId
- Источник: backend/src/routes/api.ts:265
- Доступ: токен, любая роль. Запись на курс не нужна. Курс не проверяется.
- Вход: path `courseId`. Query и пагинации нет.
- Поведение: возвращает темы курса. Несуществующий курс даёт 200 с `[]` (по коду). Ошибок нет.
- Таблицы: `ForumThread` findMany(where courseId). Include: `author` (select fullName, role), `posts` (include author select fullName, role; orderBy createdAt asc). Порядок тем: createdAt desc. Записи нет.
- Ответ: `[{id, courseId, title, author: "<ФИО автора темы>", authorRole, isResolved, createdAt: ISO, replies: [{id, author: "<ФИО>", content, createdAt: ISO}]}]`. Первое сообщение темы (создано в `POST /v1/forum/:courseId`) входит в `replies`.
- Для переноса: форма ответа собрана вручную и отличается от ответов POST (там сырые объекты Prisma). `author` здесь строка, а не объект. Сортировка по createdAt без второго ключа: при равных метках порядок не определён.

### POST /v1/forum/:courseId
- Источник: backend/src/routes/api.ts:289
- Доступ: токен, любая роль. Запись на курс и существование курса не проверяются.
- Вход: path `courseId`. Тело: `title` (string), `content` (string). Не валидируются.
- Поведение: создаёт тему и её первый пост во вложенной записи. Курса не существует: ошибка FK, ответа нет (по коду). Аудита и уведомлений нет.
- Таблицы: `ForumThread` create (courseId, authorId, title, `posts.create` с authorId и content). Include: `posts`. Вложенная запись выполняется в одной транзакции Prisma.
- Ответ: ForumThread `{id, courseId, authorId, title, isResolved, createdAt}` и `posts: [{id, threadId, authorId, content, createdAt}]`. Объекты сырые.
- Для переноса: пустые `title` и `content` не отсекаются. `title` — VarChar(255), `content` — Text. Форма ответа отличается от GET.

### POST /v1/forum/thread/:threadId/posts
- Источник: backend/src/routes/api.ts:303
- Доступ: токен, любая роль. Проверок темы, курса и записи нет. Ответ возможен и в решённой теме.
- Вход: path `threadId`. Тело: `content` (string, не валидируется).
- Поведение: создаёт пост. Темы не существует: ошибка FK, ответа нет (по коду). Уведомлений нет.
- Таблицы: `ForumPost` create(threadId, authorId, content). Include: `author` (select fullName, role).
- Ответ: ForumPost `{id, threadId, authorId, content, createdAt, author: {fullName, role}}`.
- Для переноса: пустой `content` принимается. Редактирования и удаления постов нет.

### POST /v1/forum/thread/:threadId/resolve
- Источник: backend/src/routes/api.ts:312
- Доступ: роль TEACHER или ADMIN. Владение курсом не проверяется.
- Вход: path `threadId`. Тело: `isResolved` (boolean, необязательно).
- Поведение: тема не найдена: 404 `{"error":"Тема не найдена"}`. Если `isResolved` передан, новое значение равно `(значение === true)`: строка `"true"` или число 1 дают false. Если не передан, значение переключается на противоположное прочитанному. Ответ 200.
- Таблицы: `ForumThread` findUnique(id), затем `ForumThread` update(isResolved). Переключение строится на прочитанном значении, поэтому не атомарно.
- Ответ: `{id, isResolved}`.
- Для переноса: нужна строгая проверка boolean (400 при не-boolean). Переключение лучше делать атомарно: `SET is_resolved = NOT is_resolved`.

### POST /v1/courses/:id/certificate
- Источник: backend/src/routes/api.ts:329
- Доступ: токен, любая роль. Запись на курс обязательна (иначе 404).
- Вход: path `id` (courseId). Тело не читается.
- Поведение: записи на курс нет: 404 `{"error":"Вы не записаны на курс"}`. `progress < 100`: 400 `{"error":"Курс ещё не завершён"}`. Если сертификат уже есть (findFirst по userId и courseId), возвращается он, PDF не пересоздаётся (200). Иначе PDF создаётся по пути `storage/certs/{userId}-{courseId}.pdf` относительно `process.cwd()` (`CertificateGenerator.generatePDF`, код из 16 hex-символов). Затем запись `Certificate` с `pdfS3Url = /storage/certs/<имя файла>`. Аудит: actor = ФИО студента, action = `Выдан сертификат: «{title}»`. Файл записывается до записи в БД, при ошибке БД файл остаётся на диске (по коду).
- Таблицы: `Enrollment` findUnique(userId_courseId), include `course` и `user`. `Certificate` findFirst(userId, courseId). `Certificate` create. `AuditLog` create. Транзакции нет. В схеме нет уникального индекса на (user_id, course_id): при параллельных запросах возможны два сертификата.
- Ответ: Certificate `{id, userId, courseId, certificateCode, issuedAt, pdfS3Url}`. В обеих ветках сырой объект.
- Для переноса: PDF пишется в локальный каталог. Поле названо `pdfS3Url`, но S3 не используется. Файлы под `/storage/certs/` отдаются без токена (`backend/src/app.ts:30`). PDFKit в коде не получает шрифт, используется Helvetica по умолчанию: отображение кириллицы не проверено запуском. В PHP нужна библиотека с Unicode-шрифтом. Генерация синхронная внутри запроса (ожидание `finish` потока). Нужен уникальный ключ (user_id, course_id).

### GET /v1/certificates
- Источник: backend/src/routes/api.ts:356
- Доступ: токен. Только собственные сертификаты.
- Вход: нет.
- Поведение: список без сортировки и пагинации.
- Таблицы: `Certificate` findMany(where userId). Include: `course` (select title).
- Ответ: `[{id, userId, courseId, certificateCode, issuedAt, pdfS3Url, course: {title}}]`.
- Для переноса: порядок не задан, при необходимости добавить ORDER BY issued_at desc. `pdfS3Url` — ссылка на публичный файл.

### GET /v1/certificates/verify/:code
- Источник: backend/src/routes/api.ts:364
- Доступ: без токена, публичный маршрут.
- Вход: path `code` (certificateCode, строка; формат и длина не проверяются).
- Поведение: сертификат не найден: 404 `{"error":"Сертификат не найден"}`. Иначе 200 `{valid: true, student, course, issuedAt}`. Ограничения частоты нет (отмечено как задача в `docs/AUDIT.md:50`).
- Таблицы: `Certificate` findUnique(certificateCode, уникальный). Include: `course` (select title), `user` (select fullName).
- Ответ: `{valid: true, student: string, course: string, issuedAt: ISO}`.
- Для переноса: по коду публично раскрываются ФИО студента и название курса. В MySQL с регистронезависимой collation код в нижнем регистре тоже найдётся, в Postgres нет.

### GET /v1/videos/key/:lessonId
- Источник: backend/src/routes/api.ts:373
- Доступ: токен. Ключ выдаётся, если роль TEACHER или ADMIN (для любого курса: владение не проверяется, хотя комментарий в коде говорит «собственного курса», `api.ts:385`). Иначе ключ выдаётся при наличии записи `Enrollment` на курс урока. Для остальных 403 `{"error":"Ключ для этого видео выдан не вам"}`.
- Вход: path `lessonId`.
- Поведение: урок не найден: 404 `{"error":"Видео не найдено"}`. Ключа нет: 404 `{"error":"Ключ не найден"}`. Берётся последняя по createdAt запись `VideoKey` урока. Ответ — байты `Buffer.from(keyHex, "hex")` с `Content-Type: application/octet-stream`. Это ключ AES-128 для HLS (`backend/src/services/videoPipeline.ts:29`, `:48-53`). Некорректный hex не валидируется. Аудита и учёта выдачи нет.
- Таблицы: `Lesson` findUnique(id), include `module` с `course`. `Enrollment` findUnique(userId_courseId), только для студентов. `VideoKey` findFirst(lessonId), orderBy createdAt desc. Записи нет.
- Ответ: бинарное тело (обычно 16 байт при 32 hex-символах). Ошибки отдаются JSON.
- Для переноса: ключи хранятся в БД открытым hex (`VideoKey.keyHex`, VarChar(64)), не зашифрованы. Тело целиком формируется в памяти, потоковой отдачи нет. В PHP аналог — `hex2bin`. Для роли TEACHER сценарий «зарегистрироваться с ролью TEACHER и получить ключ любого урока» проходит по коду (см. сквозное замечание 7).

### GET /v1/schedule
- Источник: backend/src/routes/api.ts:407
- Доступ: токен. Для STUDENT: вебинары курсов, на которые есть запись. Для TEACHER и ADMIN: вебинары, где `teacherId` = текущий пользователь, плюс вебинары курсов, на которые он записан. Курсы, которые он ведёт (`Course.teacherId`), сами по себе не учитываются (по коду).
- Вход: нет.
- Поведение: список вебинаров, сортировка по startTime asc, без пагинации. Студент без записей получает `[]`.
- Таблицы: `Enrollment` findMany(where userId), собирается список courseId. `Webinar` findMany(where: `OR [{teacherId}, {courseId in}]` для TEACHER и ADMIN, иначе `{courseId in}`). Include: `course` (select title), `teacher` (select fullName). orderBy startTime asc.
- Ответ: `[Webinar {id, courseId, teacherId, title, roomName, startTime, endTime, isLive, recordingS3Key, course: {title}, teacher: {fullName}}]`.
- Для переноса: `roomName` (уникальный) и `recordingS3Key` отдаются всем участникам списка. `isLive` хранится в БД и не вычисляется по времени.

### GET /v1/analytics/overview
- Источник: backend/src/routes/api.ts:422
- Доступ: роль TEACHER или ADMIN. TEACHER видит только курсы с `Course.teacherId` = текущий пользователь. ADMIN видит все курсы.
- Вход: нет.
- Поведение: агрегаты по курсам области видимости, считаются в приложении из полных выборок. `students` — число уникальных userId в записях. `avgQuizScore` — round среднего `score` по всем попыткам. `assignmentsPending` — число заданий с `status !== "GRADED"` (включая любые другие значения). `assignmentsGraded` — число со `status === "GRADED"`.
- Таблицы: `Course` findMany(where teacherId или пусто). `Enrollment` findMany(where courseId in ids). `Quiz` findMany(where lesson.module.courseId in ids), include `submissions`. `AssignmentSubmission` findMany(where assignment.lesson.module.courseId in ids), все поля. Транзакции нет.
- Ответ: `{courses, students, enrollments, completed, completionRate, avgQuizScore, quizAttempts, assignmentsPending, assignmentsGraded}`.
- Для переноса: `AssignmentSubmission.status` — `String`, default "SUBMITTED", не enum. Значения в коде сравниваются строками. Для MySQL нужно решить ENUM или VARCHAR. Агрегаты делаются через COUNT(DISTINCT), AVG и GROUP BY. Пустой список курсов даёт нули (`in: []`).

---

## Маршруты: routes/auth.ts (8)

Все маршруты смонтированы на `/v1/auth`. Функция `signToken` (`backend/src/routes/auth.ts:13-16`) формирует access-токен, см. раздел «Сервисы».

### POST /v1/auth/register
- Источник: backend/src/routes/auth.ts:18
- Доступ: без токена, публичный.
- Вход: тело. `email` (string, обязателен; формат не проверяется; не нормализуется), `password` (string, обязателен; минимальной длины НЕТ), `fullName` (string, обязателен; не trim), `role` (string, необязательно; принимаются только `STUDENT` и `TEACHER`, любое иное значение, включая `ADMIN`, молча становится `STUDENT`).
- Поведение: нет обязательных полей: 400 `{"error":"Заполните все поля"}`. Email уже занят: 409 `{"error":"Email уже зарегистрирован"}` (точное совпадение строки). Пароль хэшируется bcrypt с cost 10. Пользователь создаётся с `is2faEnabled = false`. Выдаётся токен на 7 дней. Аудит и XP не пишутся.
- Таблицы: `User` findUnique(email). `User` create. Транзакции нет. Гонка двух регистраций с одним email даёт P2002 и ответа нет (по коду).
- Ответ: `{token, user: {id, email, fullName, role, is2faEnabled}}`.
- Для переноса: саморегистрация с ролью TEACHER даёт права преподавателя (см. сквозное замечание 7). Нет проверки формата email и длины пароля. В MySQL уникальность email станет регистронезависимой при collation по умолчанию: решить явно.

### POST /v1/auth/login
- Источник: backend/src/routes/auth.ts:38
- Доступ: без токена, публичный.
- Вход: тело. `email` (string), `password` (string). Оба не проверяются. Отсутствие поля вызывает исключение в Prisma или bcrypt, ответа нет (по коду).
- Поведение: пользователь не найден: 401 `{"error":"Неверный email или пароль"}` (до bcrypt, поэтому время ответа отличается от случая с известным email). Пароль неверный: 401 с тем же текстом. Если `is2faEnabled`: 200 `{requires2fa: true, pendingToken}`, где pendingToken подписан на 10 минут и содержит `pending2fa: true`. В этом случае без аудита и XP. Иначе выдаётся токен на 7 дней, пишется аудит `Вход: <ROLE>, пароль` и вызывается `Xp.markToday` (ошибка глотается). Неудачные попытки не логируются, лимита попыток нет.
- Таблицы: `User` findUnique(email). `AuditLog` create. `ActivityDay` upsert (внутри `Xp.markToday`). Транзакции нет.
- Ответ: вариант A `{token, user: {id, email, fullName, role, is2faEnabled}}`. Вариант B `{requires2fa: true, pendingToken: string}`. Клиент различает варианты по полю `requires2fa`.
- Для переноса: один маршрут отдаёт два формата ответа. pendingToken подписан тем же `JWT_SECRET`, что и access-токен, и принимается `authenticateToken`, см. раздел «Сервисы» (риск R1). Время ответа для неизвестного и известного email различается (нет constant-time).

### POST /v1/auth/2fa/verify-login
- Источник: backend/src/routes/auth.ts:62
- Доступ: без токена. Требуется `pendingToken` из `/v1/auth/login`.
- Вход: тело. `pendingToken` (string). `code` (string, TOTP, ожидаются 6 цифр; не проверяется).
- Поведение: `jwt.verify(pendingToken)`. Любая ошибка (неверная подпись, истёк срок, ошибка БД, всё внутри одного try) даёт 403 `{"error":"Сессия 2FA истекла"}`. Если `pending2fa` не `true`: 400 `{"error":"Неверный этап входа"}`. Если у пользователя нет `totpSecret`: 400 `{"error":"2FA не настроена"}`. Код проверяется `speakeasy.totp.verify` (base32, `window: 1`, то есть ±1 шаг по 30 с). Неверный код: 400 `{"error":"Неверный код 2FA"}`, pendingToken при этом остаётся действительным до истечения срока. Успех: токен на 7 дней, аудит `Вход: <ROLE>, 2FA пройдена`, `Xp.markToday`.
- Таблицы: `User` findUnique(id из токена). `AuditLog` create. `ActivityDay` upsert. Транзакции нет.
- Ответ: `{token, user: {id, email, fullName, role, is2faEnabled}}`.
- Для переноса: pendingToken многоразовый в пределах 10 минут и не привязан к сессии или IP. Счётчика неверных кодов нет. Код TOTP не запоминается: один код можно повторно использовать в окне ±30 с (replay не закрыт).

### GET /v1/auth/me
- Источник: backend/src/routes/auth.ts:88
- Доступ: токен, собственный профиль.
- Вход: нет.
- Поведение: возвращает профиль. Если пользователь удалён, отдаётся 200 с `null` (по коду; при действующем токене маловероятно).
- Таблицы: `User` findUnique(id), select id, email, fullName, role, is2faEnabled, createdAt.
- Ответ: `{id, email, fullName, role, is2faEnabled, createdAt: ISO}`.
- Для переноса: `passwordHash` и `totpSecret` не отдаются (select). Поля кабинета (nick, theme, city, widgets) тоже не входят в этот select.

### PATCH /v1/auth/me
- Источник: backend/src/routes/auth.ts:96
- Доступ: токен, только собственный профиль.
- Вход: тело. `fullName` (string, обязателен; после trim не пустой). Остальные поля игнорируются.
- Поведение: пустое значение: 400 `{"error":"Укажите ФИО"}`. Иначе сохраняется версия после trim. Аудита нет. Снимок ФИО в уже записанных `AuditLog.actor` и в PDF сертификатов не меняется.
- Таблицы: `User` update(id), data {fullName}, select как в GET /v1/auth/me.
- Ответ: как у GET /v1/auth/me.
- Для переноса: ФИО в сертификате фиксируется на момент выдачи (по коду).

### POST /v1/auth/change-password
- Источник: backend/src/routes/auth.ts:109
- Доступ: токен, только собственный пароль.
- Вход: тело. `currentPassword` (string), `newPassword` (string). Оба обязательны.
- Поведение: нет полей: 400 `{"error":"Заполните все поля"}`. `newPassword.length < 6` (JS, UTF-16 единицы): 400 `{"error":"Новый пароль должен быть не короче 6 символов"}`. Пользователь не найден: 404 `{"error":"Пользователь не найден"}`. Текущий пароль неверный: 400 `{"error":"Неверный текущий пароль"}`. Иначе новый хэш bcrypt с cost 10. Старые JWT остаются действительными до истечения (7 дней, отзыва нет). Аудита нет. Совпадение нового пароля со старым не проверяется.
- Таблицы: `User` findUnique(id). `User` update(passwordHash). Транзакции нет.
- Ответ: `{ok: true}`.
- Для переноса: длина в JS считается в UTF-16 единицах, в PHP `mb_strlen` считает кодпоинты. Для символов вне BMP (например, эмодзи) результат различается. Инвалидации сессий нет: при переносе решить, нужна ли проверка времени смены пароля в JWT.

### POST /v1/auth/2fa/setup
- Источник: backend/src/routes/auth.ts:126
- Доступ: токен, только себя.
- Вход: тело не читается.
- Поведение: генерирует новый TOTP-секрет (`speakeasy.generateSecret({name: "SkillUp (<email>)"})`) и сохраняет его в `User.totpSecret` открытым текстом (base32). Одновременно выставляется `is2faEnabled = false`. Текущий код не требуется: у пользователя с включённой 2FA маршрут молча её выключает, достаточно access-токена. Возвращает QR-код и секрет. Аудита нет.
- Таблицы: `User` findUnique(id). `User` update(totpSecret, is2faEnabled). Транзакции нет.
- Ответ: `{qr: "data:image/png;base64,...", secret: "<base32>"}`. QR получен через `QRCode.toDataURL(otpauth_url)`.
- Для переноса: секрет возвращается клиенту и хранится открыто в VarChar(255). Нужно решить шифрование секрета на уровне приложения. Риск R2: отключение 2FA без подтверждения кодом.

### POST /v1/auth/2fa/enable
- Источник: backend/src/routes/auth.ts:137
- Доступ: токен, только себя.
- Вход: тело. `code` (string, TOTP, обязателен по смыслу; не проверяется).
- Поведение: нет `totpSecret`: 400 `{"error":"Сначала настройте 2FA"}`. Неверный код: 400 `{"error":"Неверный код 2FA"}`. Иначе `is2faEnabled = true`. Окно ±1 шаг. Аудита нет.
- Таблицы: `User` findUnique(id). `User` update(is2faEnabled).
- Ответ: `{ok: true}`.
- Для переноса: поведение при нечисловом или пустом `code` в speakeasy не проверено запуском. Возможен необработанный сбой без ответа.

---

## Маршруты: routes/admin.ts (5)

Все маршруты смонтированы на `/v1/admin`. Общая защита: `adminRouter.use(authenticateToken, requireRole(["ADMIN"]))` (`backend/src/routes/admin.ts:32`) применяется ко всему поддереву. Без токена 401, при роли не ADMIN 403. Неизвестный путь под `/v1/admin` тоже проходит проверку, затем 404.

### GET /v1/admin/users
- Источник: backend/src/routes/admin.ts:35
- Доступ: токен и роль ADMIN.
- Вход: нет. Пагинации и фильтров нет.
- Поведение: все пользователи по createdAt asc. Для каждого считается число записей на курсы (`coursesCount`).
- Таблицы: `User` findMany(orderBy createdAt asc), читаются все поля, включая `passwordHash` и `totpSecret` (в ответ не попадают). `Enrollment` count(where userId) по каждому пользователю через Promise.all (N+1).
- Ответ: `[{id, email, fullName, role, is2faEnabled, createdAt: ISO, coursesCount}]`.
- Для переноса: N+1 заменяется одним запросом с GROUP BY. Нужен select без хэша и секрета. Пагинации нет.

### POST /v1/admin/users
- Источник: backend/src/routes/admin.ts:44
- Доступ: токен и роль ADMIN.
- Вход: тело. `email` (обязателен; `String(email)`, без trim и lower-case), `password` (обязателен; `String`, длина не менее 6), `fullName` (обязателен; trim), `role` (необязательно; STUDENT, TEACHER или ADMIN; иное значение становится STUDENT).
- Поведение: нет обязательных полей: 400 `{"error":"Заполните email, пароль и ФИО"}`. Пароль короче 6 символов: 400 `{"error":"Пароль должен быть не короче 6 символов"}`. Email занят: 409 `{"error":"Email уже зарегистрирован"}`. Создаёт пользователя с bcrypt cost 10 и `is2faEnabled = false`. Аудит: actor = строка «Администратор» (не ФИО), action = `Создан пользователь <fullName>, роль: <role>`, userId = id администратора.
- Таблицы: `User` findUnique(email). `User` create. `AuditLog` create через `Audit.log` (ошибка глотается).
- Ответ: shapeUser `{id, email, fullName, role, is2faEnabled, createdAt: ISO}`.
- Для переноса: роль ADMIN можно назначить при создании. Гонка по email даёт P2002 и ответа нет (по коду). Проверка длины пароля здесь есть, в `POST /v1/auth/register` её нет.

### PATCH /v1/admin/users/:id/role
- Источник: backend/src/routes/admin.ts:72
- Доступ: токен и роль ADMIN.
- Вход: path `id` (userId). Тело: `role` (обязателен; STUDENT, TEACHER или ADMIN).
- Поведение: роль не из списка: 400 `{"error":"Неизвестная роль"}`. Пользователь не найден: 404 `{"error":"Пользователь не найден"}`. Если цель является самим администратором и новая роль не ADMIN: 400 `{"error":"Нельзя изменить собственную роль администратора"}`. Иначе роль меняется и пишется аудит: actor = «Администратор», action = `Роль изменена: <ФИО цели> → <role>`. Изменение действует сразу, потому что роль читается из БД на каждом запросе (`authenticateToken`).
- Таблицы: `User` findUnique(id). `User` update(role). `AuditLog` create.
- Ответ: shapeUser.
- Для переноса: enum `UserRole` превращается в ENUM('STUDENT','TEACHER','ADMIN'). Администратор может понизить любого пользователя, кроме себя: защита только по совпадению id. Проверка не атомарна.

### PATCH /v1/admin/users/:id/2fa
- Источник: backend/src/routes/admin.ts:90
- Доступ: токен и роль ADMIN.
- Вход: path `id`. Тело: `enabled` (boolean). Строго `true` включает 2FA. Любое другое значение (отсутствие, строка "true", число 1) выключает её без ошибки.
- Поведение: пользователь не найден: 404 `{"error":"Пользователь не найден"}`. Иначе `is2faEnabled = enabled`. `totpSecret` не меняется и не проверяется. Аудит: `2FA включена: <ФИО>` или `2FA отключена: <ФИО>` (actor «Администратор»).
- Таблицы: `User` findUnique(id). `User` update(is2faEnabled). `AuditLog` create.
- Ответ: shapeUser.
- Для переноса: включение 2FA пользователю без `totpSecret` блокирует вход. `/login` отдаёт pendingToken, `/2fa/verify-login` отвечает 400 `2FA не настроена`, а `/2fa/setup` требует токена, которого у пользователя нет. Выход из блокировки — отключение администратором. Администратор может выключить 2FA себе и другим без подтверждения (риск R12, вывод по коду auth.ts:45-49 и auth.ts:68).

### GET /v1/admin/audit
- Источник: backend/src/routes/admin.ts:101
- Доступ: токен и роль ADMIN.
- Вход: нет. Query не читается, лимит фиксирован на 30.
- Поведение: последние 30 записей журнала, новые первыми (`Audit.recent(30)`).
- Таблицы: `AuditLog` findMany(orderBy createdAt desc, take 30).
- Ответ: `[{id, actor, userId, action, at: ISO, time: "ЧЧ:ММ"}]`. `time` формируется через `Intl.DateTimeFormat("ru-RU", {hour, minute})` без явного часового пояса, то есть зависит от настроек процесса.
- Для переноса: `userId` может быть null (при удалении пользователя SetNull). Пагинации и фильтров нет. Часовой пояс для `time` нужно задать явно.

---

## Сквозные замечания для переноса

1. **Ошибки async-обработчиков (Express 4).** Из 35 маршрутов `safe` (`backend/src/middleware/safe.ts`) используется только у `POST /v1/quizzes/:id/submit` (api.ts:202). У остальных 34 исключение из Prisma, bcrypt, FK или отсутствующего поля становится отклонённым промисом, который Express 4 не перехватывает. Ответа нет, запрос висит до таймаута клиента. Процесс не падает благодаря `process.on("unhandledRejection")` (`backend/src/index.ts:15-17`). То же зафиксировано в `docs/TODO.md:23`. В Laravel исключения идут в единый обработчик, а FK и уникальность превращаются в явные 404 и 409.
2. **Глобальный обработчик ошибок.** `backend/src/app.ts:58-64` отдаёт 500 `{"error":"Внутренняя ошибка сервера"}` на любую ошибку. Сюда попадает и ошибка парсинга JSON-тела, которая у body-parser имеет статус 400, но обработчик всё равно ставит 500. Лимит тела JSON — 10 MB (`app.ts:25`). При переносе malformed JSON лучше возвращать 400.
3. **Валидация.** Схем нет. Проверки ручные, через `if (!field)`. Типы не проверяются, приведения (`Number`, `String`) выполняются неявно. Многие поля тела используются без проверки (`title`, `content`, `code`, `pendingToken`). При переносе нужны FormRequest-правила на каждый маршрут.
4. **Коды ошибок.** 400: валидация, неверный код 2FA, неверный этап входа. 401: нет токена, неверный логин. 403: неверный или просроченный JWT, нет роли, нет записи на курс, ключ не выдан, «Сессия 2FA истекла». 404 и 409 (email). Неверный и просроченный JWT даёт 403, а не 401 (`backend/src/middleware/auth.ts:29-31`). Клиент может на это опираться, при переносе это нужно сохранить или согласовать.
5. **Формы ответов.** Часть маршрутов отдаёт сырые объекты Prisma (courses, lessons, quizzes, certificates, webinars). Часть собрана вручную (forum GET, admin users, audit, user в auth). Даты передаются строками ISO (UTC). Ключи в camelCase.
6. **Публичные маршруты без токена.** `POST /v1/auth/register`, `POST /v1/auth/login`, `POST /v1/auth/2fa/verify-login` (только с pendingToken), `GET /v1/certificates/verify/:code`. Файлы `/storage/certs/*` отдаются без токена (`app.ts:30`). Остальные `/storage/*` требуют токен (`app.ts:34-39`).
7. **Саморегистрация с ролью TEACHER (`auth.ts:25-26`).** Любой может создать себе роль TEACHER. По коду это даёт: создание курсов, модулей, уроков и квизов, аналитику любого курса (api.ts:243), модерацию форума (api.ts:312) и ключ `GET /v1/videos/key/:lessonId` для любого урока без записи (api.ts:387-392). Последнее означает прямой обход записи для видео.
8. **Владение и запись.** Без проверки владения курсом (любой TEACHER или ADMIN): `POST /v1/courses/:id/modules`, `POST /v1/modules/:id/lessons`, `POST /v1/lessons/:id/quizzes`, `POST /v1/forum/thread/:threadId/resolve`, `GET /v1/analytics/course/:id`, `GET /v1/videos/key/:lessonId`. Фильтр по владению есть только в `GET /v1/analytics/overview` (для TEACHER). Без проверки записи на курс: `GET /v1/courses`, `GET /v1/courses/:id` (уроки и вебинары), `GET /v1/lessons/:id`, `POST /v1/lessons/:id/complete`, все маршруты форума. Проверка записи есть в `POST /v1/quizzes/:id/submit` (403), `POST /v1/courses/:id/certificate` (404) и `GET /v1/videos/key/:lessonId` (403 для студента).
9. **Журнал аудита.** Пишется при входе по паролю и по 2FA, завершении курса, публикации курса, выдаче сертификата и во всех действиях админки. Не пишется при неудачном входе, регистрации, смене пароля, `PATCH /v1/auth/me`, `2fa/setup`, `2fa/enable` и записи на курс. Ошибка записи глотается (`backend/src/services/audit.ts:8-11`), транзакции с бизнес-операцией нет.
10. **Транзакции.** Атомарны только вложенные записи Prisma: `POST /v1/lessons/:id/quizzes` (quiz и questions) и `POST /v1/forum/:courseId` (тема и первый пост). Остальные многошаговые сценарии выполняются как независимые запросы: `POST /v1/lessons/:id/complete`, `POST /v1/courses/:id/certificate` (файл, запись, аудит), `POST /v1/courses` (курс и аудит). Upsert в Prisma (enroll, lessonProgress, activityDay) не атомарен при гонке.
11. **Email и регистр.** В Postgres `User.email` уникален с учётом регистра, поиск точный. В MySQL с collation по умолчанию уникальность и поиск станут регистронезависимыми. Нормализация (trim и lower-case) при записи в коде сейчас не делается. Решение нужно принять при переносе.
12. **Пагинация.** Нет во всех списках этих файлов: courses, enrollments, forum, certificates, schedule, admin users. Audit ограничен фиксированным take 30.
13. **Конфликты путей.** Пути 35 маршрутов с тем же методом не повторяются в других `backend/src/routes/*.ts` (проверено grep). Порядок монтирования в `app.ts` важен для префикса `/v1`: `apiRouter` подключён последним.
14. **Ограничения частоты.** Нет rate limiting на `/v1/auth/login`, `/v1/auth/2fa/verify-login`, `/v1/auth/2fa/enable`, `/v1/certificates/verify/:code` (`docs/AUDIT.md:50`, пункт 3.2).

### Сводка рисков, найденных при чтении (по коду, без запуска)
- **R1. Обход 2FA через pendingToken.** `authenticateToken` (`middleware/auth.ts:17-27`) принимает любой токен с полем `id` и не проверяет `pending2fa`. pendingToken из `auth.ts:46-48` подписан тем же секретом. Вход по одному паролю даёт полный доступ на 10 минут.
- **R2. Отключение 2FA без кода.** `POST /v1/auth/2fa/setup` (`auth.ts:129-132`) выставляет `is2faEnabled = false` без проверки текущего TOTP.
- **R3. Саморегистрация TEACHER и ключи видео.** `auth.ts:25-26` и `api.ts:387-392`: роль TEACHER даёт ключ любого урока.
- **R4. XP за уроки без записи.** `services/xp.ts:60` и `api.ts:125-131`.
- **R5. Контент и ссылки на видео без записи.** `api.ts:16-25` и `api.ts:92-115`.
- **R6. Персональные данные в ответах.** Email преподавателя в `api.ts:32`. Email студентов в `api.ts:246` виден любому преподавателю.
- **R7. TOTP-секрет открытым текстом.** Колонка `User.totpSecret`, секрет возвращается в `auth.ts:128-134`.
- **R8. Ключи HLS открытым hex.** `VideoKey.keyHex` и `api.ts:404`.
- **R9. Публичные PDF сертификатов.** `app.ts:30` и публичная проверка с ФИО (`api.ts:364-371`).
- **R10. Нет rate limiting и lockout.** `docs/AUDIT.md:50`.
- **R11. Секреты по умолчанию.** `JWT_SECRET` не проверяется при старте, в `backend/.env.example` стоит `change_me_in_production` (`docs/AUDIT.md:49`). Секрет квизов падает на захардкоженную строку (`quizPublic.ts:17`).
- **R12. Админские действия без подтверждения.** `admin.ts:90-98`: 2FA можно выключить и включить без секрета (блокировка). Администратор может понизить другого администратора.

---

## Сервисы, используемые маршрутами

### backend/src/middleware/auth.ts

- `authenticateToken` (строки 10-32). Берёт второй сегмент заголовка `Authorization` (схема не проверяется). Нет токена: 401 `{"error":"Доступ запрещен: токен отсутствует"}`. `jwt.verify` с `process.env.JWT_SECRET`. Ошибка подписи, срока или отсутствия секрета: 403 `{"error":"Недействительный токен"}`. Нет `decoded.id`: 403 с тем же текстом. Роль и существование пользователя читаются из БД на каждом запросе (`User` select id, role). Нет пользователя: 403 `{"error":"Пользователь не найден"}`. Результат: `req.user = {id, role}`.
- `requireRole(roles)` (строки 34-41). `req.user.role` должен входить в список, иначе 403 `{"error":"Недостаточно прав доступа"}`.
- `verify2FAStep` (строки 43-66). Проверяет TOTP из заголовка `X-2FA-Code`. Не подключён ни к одному маршруту (grep по `backend/src`): это мёртвый код. Ни одно действие не требует повторного TOTP.

### JWT

- Библиотека `jsonwebtoken` ^9.0.2. Алгоритм по умолчанию HS256.
- Секрет: `process.env.JWT_SECRET`, один на все токены. Если переменная пуста, `jwt.sign` и `jwt.verify` бросают исключение. Для register и login это даёт отсутствие ответа, для authenticateToken даёт 403 (по коду). В `.env.example` стоит `change_me_in_production`, при старте значение не проверяется.
- Access-токен (`signToken`, `auth.ts:13-16`): payload `{id, role, email}`, `expiresIn: "7d"`. Для авторизации используется только `id`. `role` и `email` в токене информативны, роль берётся из БД. Отзыва нет. Смена пароля токены не инвалидирует.
- Pending-токен (`auth.ts:46-48`): payload `{id, pending2fa: true}`, `expiresIn: "10m"`. Claim `pending2fa` проверяется только в `/v1/auth/2fa/verify-login` (`auth.ts:66`). В `authenticateToken` он не проверяется, поэтому pending-токен открывает маршруты с токеном в течение 10 минут (R1).
- Нет `iss`, `aud`, `jti`, `nbf`. Нет ротации и refresh-токена.

### 2FA (TOTP)

- Библиотеки: `speakeasy` ^2.0.0 для TOTP. `qrcode` ^1.5.4 для QR (`QRCode.toDataURL`).
- Генерация: `speakeasy.generateSecret({name: "SkillUp (<email>)"})` возвращает base32 (`auth.ts:128`). Параметры TOTP (HMAC-SHA1, шаг 30 с, 6 цифр) берутся по умолчанию библиотеки и в коде не задаются явно.
- Проверка: `speakeasy.totp.verify({secret, encoding: "base32", token, window: 1})` принимает код текущего шага и ±1 шаг. Защиты от replay (запоминания последнего шага) нет. Счётчика неверных попыток нет.
- Хранение: `User.totpSecret` (VarChar(255), открытым текстом, base32) и `User.is2faEnabled` (Boolean, по умолчанию false). Секрет возвращается клиенту из `/2fa/setup`.
- Жизненный цикл: `/2fa/setup` генерирует секрет и ставит `is2faEnabled = false`. `/2fa/enable` проверяет код и ставит `true`. Вход при `true`: `/login` отдаёт `{requires2fa, pendingToken}`. Затем `/2fa/verify-login` принимает pendingToken и code и выдаёт полный токен. Админ переключает флаг через `/v1/admin/users/:id/2fa`, секрет при этом не меняется.
- Риски: R1, R2, R7, R12.

### Хэш пароля

- Библиотека `bcryptjs` ^2.4.3 (чистый JS). `bcrypt.hash(password, 10)`, cost 10: в register (`auth.ts:27`), change-password (`auth.ts:121`) и admin create (`admin.ts:61`). Проверка: `bcrypt.compare(input, user.passwordHash)` (`auth.ts:42`, `auth.ts:119`).
- Колонка `password_hash` (VarChar(255)). Pepper не используется.
- Перенос: хэши bcryptjs имеют префикс `$2a$`. PHP `password_verify` должен их принимать, но это нужно проверить на существующем хэше (не выполнено). Для новых хэшей `password_hash($p, PASSWORD_BCRYPT, ['cost' => 10])` даёт совместимый cost.

### Проверка ролей

- Роли: enum `UserRole` (STUDENT, TEACHER, ADMIN). Роль из JWT не доверяется: `authenticateToken` перечитывает её из БД.
- Групповые проверки в api.ts: `requireRole(["TEACHER","ADMIN"])` стоит на 7 маршрутах (создание курса, модуля, урока и квиза, аналитика курса, resolve форума, overview). `requireRole(["ADMIN"])` стоит на всём `/v1/admin`.
- Владение и запись проверяются точечно, см. сквозное замечание 8.

### backend/src/services/quizEngine.ts

- Класс `QuizEngine.evaluateSubmission(questions, userAnswers)`. Вход: `questions: [{id, type, points, payload}]`, `userAnswers: {[questionId]: UserAnswerPayload}`. Выход: `{totalEarnedPoints, maxPossiblePoints, percentage, detailedResults: [{questionId, isCorrect, points}]}`.
- Правила подробно описаны в `POST /v1/quizzes/:id/submit`. Нет ответа на вопрос: 0 баллов.
- Типы: `QuestionPayload` = `{options?: [{id, text, isCorrect?}], matchingPairs?: [{leftId, leftText, rightId, rightText}], correctAnswers?: string[], caseSensitive?: boolean}`. `UserAnswerPayload` = `{questionId, selectedOptionIds?, matchingAnswers?, textAnswer?}`.
- Вычисляется в приложении, не в БД.

### backend/src/services/quizPublic.ts

- `opaqueId(questionId, side, id)`: префикс `side` (`l` или `r`) и первые 16 hex-символов HMAC-SHA256(secret, `${questionId}:${side}:${id}`). Секрет: `QUIZ_ID_SECRET`, затем `JWT_SECRET`, затем `"skillup-dev-quiz-secret"` (строка 17).
- `publicMatchingPairs(questionId, pairs, random = Math.random)`: левые части остаются на месте, правые перемешиваются Фишером — Йетсом. Вызов из `GET /v1/lessons/:id`.
- `resolveMatchingAnswers(questions, answers)`: непрозрачные id возвращаются к исходным, неизвестные становятся `__invalid__`. Вызов из `POST /v1/quizzes/:id/submit`.
- HMAC детерминирован: для одного секрета и вопроса один и тот же исходный id всегда даёт один непрозрачный id.

### backend/src/services/certificateGenerator.ts

- `CertificateGenerator.generatePDF(studentName, courseTitle, outputPath)` возвращает `Promise<{path, certCode}>`. Создаёт каталог рекурсивно. Рисует PDF A4 landscape через PDFKit: рамка, заголовок «СЕРТИФИКАТ», ФИО, название курса, код проверки, дата (`toLocaleDateString("ru-RU")`). Код: `crypto.randomBytes(8)` в hex верхнего регистра (16 символов). Шрифт не регистрируется. Промис завершается по событию `finish` потока.
- Вызов: `POST /v1/courses/:id/certificate`.

### backend/src/services/audit.ts

- `Audit.log(userId|null, actor, action)` делает `AuditLog.create`. Ошибки глотаются с записью в console.error.
- `Audit.recent(limit = 30)`: limit ограничивается диапазоном 1..100, сортировка createdAt desc, результат `{id, actor, userId, action, at: ISO, time: "ЧЧ:ММ"}`.
- Вызовы в маршрутах: api.ts:48, 163, 352; auth.ts:54, 77; admin.ts:67, 85, 96, 102.

### backend/src/services/xp.ts (части, которые вызываются из этих маршрутов)

- `Xp.markToday(userId)`: upsert `ActivityDay` (userId, day). Значение day — UTC-полночь локальной даты сервера. Возвращает длину серии (`streakOf`, до 400 записей). Вызовы: `POST /v1/lessons/:id/complete` (api.ts:131, ошибка глотается), `POST /v1/auth/login` (auth.ts:55), `POST /v1/auth/2fa/verify-login` (auth.ts:78).
- В этих маршрутах XP не записывается. `breakdownOf` вычисляет его при чтении: уроки по 10 XP (`LessonProgress.completed`, без проверки записи, `xp.ts:60`), квизы `round(score / 100 * сумма points) * 4`, практика по 25, события по 5. Уровень: `min(5, floor(sqrt(xp / 40)))`.
- Для переноса: XP — производная величина, в MySQL её считают запросами, отдельного поля нет.

### backend/src/middleware/safe.ts

- `safe(handler)`: вызывает `handler(req, res).catch(next)`. Отклонённый промис уходит в обработчик ошибок `app.ts`, ответ 500 JSON. Среди 35 маршрутов используется только в `POST /v1/quizzes/:id/submit`.

### backend/src/app.ts: раздача /storage (связано с сертификатами)

- `app.use("/storage")` (`app.ts:27-42`): пути `/certificates/*` и `/certs/*` отдаются без токена. Остальные пути требуют `authenticateToken`. Каталог: `process.cwd()/storage`.

---

## Расхождения и нерешённые вопросы

- `backend/src/routes/api.ts:385`: комментарий говорит «собственного курса», код этого не проверяет.
- `docs/TODO.md:23` говорит, что `safe` защищает «каталог тестов». В файлах этого охвата `safe` стоит только у `POST /v1/quizzes/:id/submit`. В `routes/dashboard.ts` он тоже используется, но это вне охвата.
- Не проверено запуском: ответ при невалидном UUID и при отсутствующих обязательных полях (вывод «ответа нет» сделан по коду); поведение speakeasy при нечисловом или пустом `code`; отображение кириллицы в PDFKit без шрифта; порядок строк там, где нет orderBy.
- Не читались: `backend/src/prisma.ts`, `backend/tests`, `backend/src/services/videoPipeline.ts` (только фрагменты), `backend/src/routes/videos.ts` (только grep по videoKey), `docs/AUDIT.md` (только grep).
