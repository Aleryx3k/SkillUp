# Инвентаризация для переноса: вебинары, видео, WebSocket-хаб, Jitsi, каркас сервера

Охват: `backend/src/routes/webinars.ts` (14 маршрутов), `backend/src/routes/videos.ts` (6 маршрутов), затем отдельными разделами: WebSocket-хаб, видеоконвейер/хранилище/загрузки, Jitsi, каркас (`app.ts`, `index.ts`), переменные окружения.

Как составлено: только чтение кода (`backend/src`, `backend/prisma/schema.prisma`, для сверки — `tests/*`, `frontend/src/components/{WebinarChat,VideoPlayer}.tsx`, `frontend/src/pages/WebinarPage.tsx`, `nginx.conf`, `docker-compose.yml`, `Dockerfile.backend`, `node_modules/ioredis`, `node_modules/ws`). Сервер, тесты и сборка не запускались. Пометка «НЕ ПРОВЕРЕНО ЗАПУСКОМ» означает вывод из кода/исходников библиотек, а не наблюдение. Номера строк даны для текущего состояния репозитория (ветка master, коммит ed86524).

Монтирование (app.ts:44-55): `webinarsRouter` и `videosRouter` подключены как `app.use("/v1", ...)`, поэтому полный путь = `/v1` + путь из файла.

## Оглавление маршрутов

| № | Метод | Путь | Источник |
|---|-------|------|----------|
| 1 | GET | /v1/webinars | backend/src/routes/webinars.ts:55 |
| 2 | POST | /v1/webinars | backend/src/routes/webinars.ts:66 |
| 3 | POST | /v1/webinars/:id/live | backend/src/routes/webinars.ts:91 |
| 4 | GET | /v1/webinars/:id/token | backend/src/routes/webinars.ts:104 |
| 5 | GET | /v1/webinars/:id | backend/src/routes/webinars.ts:129 |
| 6 | POST | /v1/webinars/:id/attendance | backend/src/routes/webinars.ts:152 |
| 7 | POST | /v1/webinars/:id/attendance/leave | backend/src/routes/webinars.ts:196 |
| 8 | GET | /v1/webinars/:id/report | backend/src/routes/webinars.ts:213 |
| 9 | GET | /v1/webinars/:id/poll | backend/src/routes/webinars.ts:264 |
| 10 | POST | /v1/webinars/:id/poll | backend/src/routes/webinars.ts:288 |
| 11 | GET | /v1/webinars/:id/messages | backend/src/routes/webinars.ts:324 |
| 12 | POST | /v1/webinars/:id/recording | backend/src/routes/webinars.ts:349 |
| 13 | DELETE | /v1/webinars/:id/recording | backend/src/routes/webinars.ts:384 |
| 14 | GET | /v1/webinars/:id/recording | backend/src/routes/webinars.ts:404 |
| 15 | GET | /v1/lessons/:id/video | backend/src/routes/videos.ts:19 |
| 16 | POST | /v1/lessons/:id/video | backend/src/routes/videos.ts:37 |
| 17 | POST | /v1/lessons/:id/video/subtitles/generate | backend/src/routes/videos.ts:89 |
| 18 | POST | /v1/lessons/:id/video/subtitles | backend/src/routes/videos.ts:118 |
| 19 | DELETE | /v1/lessons/:id/video | backend/src/routes/videos.ts:143 |
| 20 | GET | /v1/media/capabilities | backend/src/routes/videos.ts:166 |

Не в этих файлах, но связано (описано справочно в разделе 2): `GET /v1/videos/key/:lessonId` (api.ts:373 — выдача ключа AES-128), `GET /v1/schedule` (api.ts:407 — расписание вебинаров). В `webinars.ts` нет маршрутов редактирования и удаления вебинара.

---

## Общее для всех маршрутов этих двух файлов

**Аутентификация (`middleware/auth.ts:10`, `authenticateToken`).** Заголовок `Authorization: <что угодно> <jwt>`: берётся второй токен после пробела (слово `Bearer` не проверяется). Проверка `jwt.verify(token, JWT_SECRET)`, без ограничения алгоритмов; в payload обязательно поле `id`. Роль всегда читается из БД (`User.role`), в `req.user` кладутся `{id, role}`. Ошибки:
- нет токена: 401 `{"error":"Доступ запрещен: токен отсутствует"}`;
- плохая подпись, истёк срок, нет `id`, любая ошибка внутри блока: 403 `{"error":"Недействительный токен"}` (то есть недействительный токен — 403, а не 401);
- пользователь из токена не найден в БД: 403 `{"error":"Пользователь не найден"}`.

`authenticateToken` принимает и «ожидающий 2FA» токен (`routes/auth.ts:46`: `{id, pending2fa:true}`, 10 минут, тем же секретом): поле `pending2fa` не проверяется ни здесь, ни в хабе WebSocket. Это дыра в 2FA, вне охвата файла, но при переносе нужно решить осознанно.

**Роли (`requireRole`, auth.ts:34).** Нет роли в списке: 403 `{"error":"Недостаточно прав доступа"}`. Порядок цепочки на маршрутах с загрузкой файла: `authenticateToken` → `requireRole` → `multer` → обработчик (файл целиком скачивается во временную папку ДО проверок существования/владения).

**Хелперы вебинара (webinars.ts:38-51).**
- `isPrivileged(webinar, userId, role)` = `role === "ADMIN" || webinar.teacherId === userId` («ведущий или админ»).
- `canAccess(...)` = `isPrivileged` ИЛИ существует `Enrollment (userId, courseId)` вебинара. Преподаватель, не являющийся ведущим и не записанный на курс, доступа не имеет (403).
- Тексты ошибок: 404 `{"error":"Вебинар не найден"}`, 403 `{"error":"Нет доступа к вебинару"}`.

**Обработка ошибок в этих двух файлах.** Ни один обработчик не обёрнут в `safe()` (`middleware/safe.ts`), в Express 4 отклонённый промис async-обработчика никто не ловит. Следствие: любая ошибка Prisma (не-UUID в `:id` → P2023, FK-нарушение, отсутствующая запись при `update` → P2025, невалидная дата, пропущенное обязательное поле) приводит к тому, что ответ НЕ отправляется (запрос висит до таймаута клиента), в лог пишется `[api] unhandledRejection: ...` (index.ts:15), процесс не падает. В таблице маршрутов ниже это называется «зависание». Поведение Prisma для не-UUID — НЕ ПРОВЕРЕНО ЗАПУСКОМ (тесты проверяют только нулевой валидный UUID `00000000-0000-4000-8000-000000000000` → 404). Для Laravel: `whereUuid('id')` / route-model binding дадут 404, это сознательное отличие.

Ошибки multer (превышение размера, неверное имя поля) идут в `next(err)` и превращаются глобальным обработчиком в 500 `{"error":"Внутренняя ошибка сервера"}` (код 413/400 не используется, `err.status` игнорируется, см. раздел 4).

**Формат данных.** Все id — UUID v4 (строки). Даты Prisma сериализуются как ISO 8601 UTC с миллисекундами (`2026-10-15T12:00:00.000Z`). Ответы — «голые» строки Prisma (camelCase, без обёртки `data`), пагинации нигде нет. Журнал аудита (`services/audit.ts`) и XP (`services/xp.ts`) в этих файлах не используются; уведомления — только в `POST /v1/webinars`.

**Константы (webinars.ts:18-24).** `MAX_ATTENDEES = 500`; `POLL_OPTIONS = ["Да, понятно", "Частично", "Нужен разбор"]` (экспортируется, другими файлами не используется); `HEARTBEAT_CAP_SEC = 120`; `ACTIVE_WINDOW_MS = 180000` (3 минуты).

### Модели Prisma, затрагиваемые этими файлами (для схемы MySQL)

| Модель (таблица) | Поля, используемые кодом | Особенности |
|---|---|---|
| User (`users`) | id, fullName (`full_name`), email, role (enum UserRole: STUDENT/TEACHER/ADMIN) | роль берётся из БД при каждом запросе |
| Enrollment (`enrollments`) | userId, courseId | уникальный индекс (userId, courseId) |
| Webinar (`webinars`) | id, courseId, teacherId, title (varchar 255), roomName (varchar 255, UNIQUE), startTime, endTime (timestamptz), isLive (bool, default false), recordingS3Key (varchar 512, null) | каскадное удаление при удалении курса/преподавателя |
| WebinarAttendance (`webinar_attendance`) | id, webinarId, userId, joinedAt, lastSeenAt (default now), leftAt (null), durationSec (int, default 0) | ТОЛЬКО индекс (webinarId); уникальности (webinarId, userId) НЕТ |
| WebinarMessage (`webinar_messages`) | id, webinarId, userId (null, без FK на User), authorName (255), role (varchar 20, default 'STUDENT'), text (text), createdAt, deletedAt (null) | индекс (webinarId, createdAt); мягкое удаление; гости имеют userId = null |
| WebinarPollVote (`webinar_poll_votes`) | id, webinarId, userId, optionIndex (int), createdAt | уникальный индекс (webinarId, userId) |
| Notification (`notifications`) | userId, type (40), title (255), body (text, null), link (512, null), isRead, createdAt | индекс (userId, isRead) |
| Lesson (`lessons`) | id, videoStatus (enum VideoStatus: NONE/UPLOADED/PROCESSING/READY/FAILED, default NONE), videoS3Key (512), videoUrl (512), hlsPlaylistUrl (512), subtitlesVttUrl (512), videoError (text) | статус UPLOADED нигде не выставляется |
| VideoKey (`video_keys`) | id, lessonId, keyHex (varchar 64), createdAt | уникальности по lessonId нет; ключ хранится открытым текстом (hex) |

---

## Маршруты webinars.ts

### GET /v1/webinars
- Источник: backend/src/routes/webinars.ts:55
- Доступ: токен (любая роль). Фильтра по записи на курс или по владельцу нет.
- Вход: нет.
- Поведение: отдаёт ВСЕ вебинары всех курсов любому авторизованному пользователю, по возрастанию `startTime`. Валидации и ошибок помимо ошибок токена нет.
- Таблицы: `Webinar.findMany` с `include: {course:{select:{title}}, teacher:{select:{fullName}}}`, `orderBy startTime asc`. Без пагинации.
- Ответ: массив `[{id, courseId, teacherId, title, roomName, startTime, endTime, isLive, recordingS3Key, course:{title}, teacher:{fullName}}]` (все скалярные поля строки, включая `roomName` и `recordingS3Key`).
- Для переноса: `roomName` и `recordingS3Key` утекают всем авторизованным (на `roomName` держится вход в WS-комнату без проверок, см. раздел 1). Если фильтр/сокрытие полей вводится, это изменение контракта. UUID → CHAR(36)/BINARY(16), даты — UTC.

### POST /v1/webinars
- Источник: backend/src/routes/webinars.ts:66
- Доступ: роли TEACHER, ADMIN. Проверки, что преподаватель владеет курсом `courseId`, НЕТ (любой преподаватель создаёт вебинар для любого курса); `teacherId = req.user.id` (если создаёт ADMIN, ведущим становится он).
- Вход: JSON-тело `{courseId: UUID-строка, title: строка ≤255, startTime, endTime}`; `startTime`/`endTime` оборачиваются в `new Date(...)` (строка ISO или число в мс). Валидации в коде нет вообще; обязательность следует только из схемы БД.
- Поведение: создаёт вебинар (`roomName = "skillup-" + crypto.randomBytes(6).toString("hex")`, то есть 12 hex-символов; `isLive=false`), затем синхронно (await) рассылает уведомление всем записанным на курс, КРОМЕ создателя: `type "WEBINAR_NEW"`, `title "Новый вебинар: {title}"`, `body "Начало: {new Date(startTime).toLocaleString("ru-RU")}"` (формат вида `15.10.2026, 14:30:00`, зависит от часового пояса процесса Node), `link "/webinars/{id}"`. Ошибки рассылки глотаются (`console.error`). Пропущенное поле, невалидная дата, несуществующий/не-UUID курс → ошибка Prisma → зависание (ответа нет). Порядок `endTime > startTime` не проверяется. Код ответа 200 (не 201).
- Таблицы: `Webinar.create`; в `Notifications.sendCourse`: `Enrollment.findMany {courseId, userId != creator}` (select userId), затем `Notification.createMany` (по строке на каждого записанного; если записанных нет, возврат без записи).
- Ответ: созданная строка `{id, courseId, teacherId, title, roomName, startTime, endTime, isLive:false, recordingS3Key:null}`.
- Для переноса: рассылка идёт в цикле запроса (для большого курса вынести в очередь, но семантику «кроме создателя» сохранить). Формат даты в `body` уведомления нужно воспроизвести вручную (`d.m.Y, H:i:s`, ru-RU) и зафиксировать часовой пояс. Решить, какие коды вернуть при невалидном теле (в Node — зависание, то есть контракта по ошибкам валидации нет).

### POST /v1/webinars/:id/live
- Источник: backend/src/routes/webinars.ts:91
- Доступ: роли TEACHER, ADMIN. Проверки «ведущий этого вебинара» НЕТ: любой преподаватель может переключить чужой вебинар.
- Вход: `:id` — UUID вебинара; JSON-тело `{isLive: boolean}`. Значение учитывается только как `req.body.isLive === true`; всё остальное (`"true"`, `1`, отсутствие поля) = `false`.
- Поведение: выставляет `isLive`. Нет проверки существования: несуществующий id → P2025 → зависание, 404 не отдаётся. Уведомлений и журнала нет.
- Таблицы: `Webinar.update where id`.
- Ответ: полная обновлённая строка `Webinar` (как в п. 2).
- Для переноса: строгое сравнение с булевым `true`; в Laravel не использовать `boolean()`-приведение (оно примет `"1"`/`"true"`). Решить, добавлять ли проверку владельца и 404 (в Node их нет).

### GET /v1/webinars/:id/token
- Источник: backend/src/routes/webinars.ts:104
- Доступ: токен + `canAccess` (ADMIN, ведущий или записанный на курс). 404 «Вебинар не найден», 403 «Нет доступа к вебинару».
- Вход: `:id` UUID.
- Поведение: подписывает JWT для Jitsi (`JitsiWebinarManager.generateWebinarToken`, см. раздел 3). Модераторские права в токене получают привилегированные (`isPrivileged`). Состояние `isLive` не проверяется: токен выдаётся до начала и после конца.
- Таблицы: `Webinar.findUnique`; для непривилегированных `Enrollment.findUnique(userId_courseId)`; `User.findUnique` (id, fullName, email для токена).
- Ответ: `{token: string, roomName: string, domain: JITSI_DOMAIN || "meet.jit.si", isTeacher: boolean (=isPrivileged), recordingUrl: string|null, isLive: boolean}`; `recordingUrl` = `storage.publicUrl(recordingS3Key)` (для local — относительный `/storage/recordings/...`, для S3 — абсолютный).
- Для переноса: JWT HS256 (секрет `JITSI_APP_SECRET`), состав полей в разделе 3. `domain` без схемы. Поле `isTeacher` фактически означает «ведущий или админ».

### GET /v1/webinars/:id
- Источник: backend/src/routes/webinars.ts:129
- Доступ: токен + `canAccess`. 404/403 как выше.
- Вход: `:id` UUID.
- Поведение: возвращает вебинар с расширением; `activeAttendees` = число строк посещаемости с `leftAt IS NULL` и `lastSeenAt >= now - 3 мин` (включая строку самого ведущего и возможные дубликаты).
- Таблицы: `Webinar.findUnique` с `include course{title}, teacher{fullName}`; `Enrollment.findUnique` (если не привилегирован); `WebinarAttendance.count {webinarId, leftAt:null, lastSeenAt >= now-180s}`.
- Ответ: `{id, courseId, teacherId, title, roomName, startTime, endTime, isLive, recordingS3Key, course:{title}, teacher:{fullName}, recordingUrl: string|null, activeAttendees: int, maxAttendees: 500, canModerate: boolean}`.
- Для переноса: `canModerate` = `isPrivileged` (ведущий или ADMIN). Окно «3 минуты» считается по серверным часам (`now()` процесса, не БД).

### POST /v1/webinars/:id/attendance
- Источник: backend/src/routes/webinars.ts:152
- Доступ: токен + `canAccess`. Привилегированные (ведущий/ADMIN) исключены из лимита мест.
- Вход: `:id` UUID; тело игнорируется (фронтенд шлёт `{}` раз в 30 с, WebinarPage.tsx:71-74).
- Поведение: heartbeat посещаемости. Если записи (webinarId, userId) нет: для непривилегированного проверяется лимит (число других пользователей с `leftAt NULL` и `lastSeenAt` за 3 минуты; `>= 500` → 409 `{"error":"Вебинар заполнен (лимит 500 зрителей)"}`), затем создаётся строка (`joinedAt=lastSeenAt=now`), ответ 201 `{attendanceId, durationSec: 0}`. Если запись есть: `elapsed = min(max(0, floor((now - lastSeenAt)/1000)), 120)`; `durationSec += elapsed`, `lastSeenAt = now`, `leftAt = null`, ответ 200 `{attendanceId, durationSec}`. Лимит не проверяется для уже существующей записи (в том числе после выхода и возвращения при полном вебинаре).
- Таблицы: `Webinar.findUnique`; `Enrollment.findUnique`; `WebinarAttendance.findFirst {webinarId,userId}` (без orderBy; при дубликатах берётся произвольная); `WebinarAttendance.count`; `create` или `update`. Транзакций нет.
- Ответ: 201/200 `{attendanceId: UUID, durationSec: int}`; 409 `{error}`.
- Для переноса: гонка «найти-потом-создать» без уникального индекса: параллельные первые heartbeat могут создать дубликаты (в отчёте появятся два ряда одного пользователя); проверка лимита тоже не атомарна. Добавление UNIQUE(webinar_id, user_id) в MySQL изменит поведение на корректное, но в уже выгруженных данных могут быть дубли (проверить перед миграцией). После `leave` повторный вход добавляет до 120 с «отсутствия» (`lastSeenAt` остался временем выхода): это текущее поведение, не намеренная логика. Серверное время считать в одной зоне (UTC).

### POST /v1/webinars/:id/attendance/leave
- Источник: backend/src/routes/webinars.ts:196
- Доступ: токен. Проверок существования вебинара и `canAccess` НЕТ.
- Вход: `:id` UUID; тело игнорируется (фронтенд шлёт `{}` при `beforeunload` и размонтировании, WebinarPage.tsx:72-79).
- Поведение: если записи нет, 200 `{ok:true}` (идемпотентно, в том числе для постороннего и несуществующего вебинара с валидным UUID). Иначе докидывает `elapsed` (тот же расчёт с потолком 120 с), ставит `lastSeenAt = leftAt = now`.
- Таблицы: `WebinarAttendance.findFirst {webinarId: :id, userId}`, `update`.
- Ответ: `{ok: true}` или `{ok: true, durationSec: int}`.
- Для переноса: ответа 404/403 нет и в новой версии быть не должно, если фронтенд полагается на идемпотентность (вызов идёт на выгрузке страницы).

### GET /v1/webinars/:id/report
- Источник: backend/src/routes/webinars.ts:213
- Доступ: роли TEACHER, ADMIN и дополнительно `isPrivileged` (ведущий этого вебинара или ADMIN). Студент: 403 «Недостаточно прав доступа»; преподаватель-не-ведущий: 403 `{"error":"Отчёт доступен только ведущему вебинара"}`; вебинар не найден: 404.
- Вход: `:id` UUID.
- Поведение: строит отчёт посещаемости. `attended = durationSec > 0`; `avgDurationSec = round(sum/total)` (0 при пустом списке); `maxDurationSec`; `totalHours = round(sum/3600 * 10)/10`. В список входят все роли, в том числе строка самого ведущего, если он слал heartbeat; дубликаты пользователя не склеиваются.
- Таблицы: `Webinar.findUnique`; `WebinarAttendance.findMany {webinarId}` с `include user{fullName,email,role}`, `orderBy durationSec desc`; `Enrollment.count {courseId}` (поле `invited`).
- Ответ: `{webinar:{id,title,startTime,endTime,isLive}, summary:{invited, totalParticipants, attendedCount, avgDurationSec, maxDurationSec, totalHours}, participants:[{userId, fullName, email, role, joinedAt, leftAt|null, durationSec, attended}]}`.
- Для переноса: `Math.round` (половина вверх) для положительных чисел совпадает с `round()` PHP; сохранить порядок вычислений (сначала `sum/total`, затем округление). Порядок строк при равных `durationSec` не определён. `joinedAt` — время первого входа (при возвратах не меняется).

### GET /v1/webinars/:id/poll
- Источник: backend/src/routes/webinars.ts:264
- Доступ: токен + `canAccess`. 404/403 как выше.
- Вход: `:id` UUID.
- Поведение: считает результаты опроса по фиксированному списку `POLL_OPTIONS` (3 варианта, общие для всех вебинаров, в БД не хранятся).
- Таблицы: `WebinarPollVote.findMany {webinarId}` (select optionIndex, userId); подсчёт в памяти.
- Ответ: `{options: ["Да, понятно","Частично","Нужен разбор"], counts:[int,int,int], total: int, percentages:[int,int,int] (round(c/total*100), 0 при total=0), myVote: int|null}`.
- Для переноса: сумма процентов может не равняться 100 (округление каждого). Подсчёт можно сделать `GROUP BY option_index`.

### POST /v1/webinars/:id/poll
- Источник: backend/src/routes/webinars.ts:288
- Доступ: токен + `canAccess` (ведущий и ADMIN тоже могут голосовать).
- Вход: `:id` UUID; тело `{optionIndex: число}`. Разбор: `Number(req.body?.optionIndex)`; допустимо целое от 0 до 2.
- Поведение: 400 `{"error":"Некорректный вариант ответа"}`, если не целое или вне 0..2. Один голос на пользователя; повторный голос перезаписывает выбор. Из-за приведения JS-типов `null`, `""`, `false`, `[]` дают 0 (голос за первый вариант), `"1"`, `true`→1 принимаются; отсутствие поля (`undefined`) → NaN → 400. Порядок проверок: 404 → 403 → 400.
- Таблицы: `WebinarPollVote.upsert` по уникальному ключу `webinarId_userId` (update `{optionIndex}`, create `{webinarId,userId,optionIndex}`), затем `findMany` всех голосов вебинара (два шага, не атомарно, без транзакции).
- Ответ: как в GET poll, но `myVote = optionIndex` (число).
- Для переноса: UPSERT по UNIQUE(webinar_id, user_id) (`updateOrCreate`/`INSERT ... ON DUPLICATE KEY UPDATE`). Воспроизвести приведение `Number()` или сознательно ужесточить (тогда `null` перестанет засчитываться как 0).

### GET /v1/webinars/:id/messages
- Источник: backend/src/routes/webinars.ts:324
- Доступ: токен + `canAccess`. 404/403 как выше.
- Вход: `:id` UUID.
- Поведение: история чата для догрузки в UI. Берутся ПЕРВЫЕ (самые старые) 300 сообщений по возрастанию времени, а не последние 300: в длинном чате новые сообщения в историю не попадают. Текст удалённых сообщений скрыт.
- Таблицы: `WebinarMessage.findMany {webinarId}`, `orderBy createdAt asc`, `take 300`.
- Ответ: массив (без обёртки) `[{id, from: authorName, role, text: string|null (null если deletedAt), at: createdAt ISO, deleted: boolean}]`.
- Для переноса: `userId` автора наружу не отдаётся. Сохранить порядок `asc` + лимит 300 или осознанно сменить на «последние 300» (изменение поведения).

### POST /v1/webinars/:id/recording
- Источник: backend/src/routes/webinars.ts:349
- Доступ: роли TEACHER, ADMIN + `isPrivileged` (ведущий или ADMIN).
- Вход: `:id` UUID; `multipart/form-data`, одно поле-файл `file` (multer `uploadRecording.single("file")`, лимит 4 GiB, фильтра типов нет). Файл сначала целиком пишется во временную папку `storage/tmp` и только потом проверяются вебинар и права.
- Поведение: нет файла → 400 `{"error":"Файл записи не загружен"}`; вебинара нет → 404 (временный файл удаляется); не ведущий → 403 `{"error":"Загружать запись может только ведущий вебинара"}` (файл удаляется). При замене старый объект удаляется из хранилища (`deleteKey`, ошибка игнорируется), затем сохраняется новый: `key = "recordings/{webinar.id}{ext}"`, где `ext` = `path.extname(originalname)` в нижнем регистре, при отсутствии — `".mp4"`. `Content-Type` берётся из `file.mimetype` клиента (для S3; local игнорирует). Временный файл удаляется. Ошибки multer (размер, имя поля) → 500.
- Таблицы: `Webinar.findUnique`; `Webinar.update {recordingS3Key: key}`; хранилище (раздел 2).
- Ответ: `{ok: true, recordingUrl: storage.publicUrl(key), key}`.
- Для переноса: удаление старого файла выполняется ДО сохранения нового (при сбое сохранения БД ссылается на удалённый ключ). Если новое расширение отличается, старый ключ удалён, но новый не пересекается. 4 GiB: `upload_max_filesize`/`post_max_size`, PHP `max_execution_time`, nginx `client_max_body_size` (в `nginx.conf` сейчас 2g, то есть записи >2 GiB nginx отвергнет с 413, хотя multer разрешает 4 GiB). Тип файла не проверяется; `ext` берётся из имени клиента (рекомендуется белый список при переносе, но это изменение контракта).

### DELETE /v1/webinars/:id/recording
- Источник: backend/src/routes/webinars.ts:384
- Доступ: роли TEACHER, ADMIN + `isPrivileged`.
- Вход: `:id` UUID.
- Поведение: 404 «Вебинар не найден»; не ведущий → 403 `{"error":"Удалять запись может только ведущий вебинара"}`. Удаляет объект из хранилища (ошибка игнорируется) и обнуляет `recordingS3Key`. Если записи не было, всё равно 200.
- Таблицы: `Webinar.findUnique`, `Webinar.update {recordingS3Key: null}`.
- Ответ: `{ok: true}`.
- Для переноса: при ошибке удаления файла в БД всё равно ставится NULL (файл-сирота).

### GET /v1/webinars/:id/recording
- Источник: backend/src/routes/webinars.ts:404
- Доступ: токен + `canAccess`.
- Вход: `:id` UUID.
- Поведение: отдаёт ссылку на запись, сам файл здесь не стримится.
- Таблицы: `Webinar.findUnique`, при необходимости `Enrollment.findUnique`.
- Ответ: `{recordingUrl: string|null}`. Для `STORAGE_DRIVER=local` значение вида `/storage/recordings/{id}.mp4` (относительное); для `s3` — абсолютный публичный URL бакета.
- Для переноса: защита самого файла в нынешней реализации отсутствует (см. «Статическая раздача /storage» в разделе 2: авторизованная выдача `/storage/recordings/...` не реализована, а S3-бакет в docker-compose публичный). Проверка `canAccess` здесь защищает только выдачу ссылки.

---

## Маршруты videos.ts

Общее: файловые операции видео привязаны к `process.cwd()/storage` (локальное хранилище) и к `services/storage.ts`; ключи объектов `videos/{lessonId}/...` (раздел 2). Проверок «преподаватель владеет курсом урока» нет ни на одном маршруте: любой TEACHER/ADMIN работает с любым уроком.

### GET /v1/lessons/:id/video
- Источник: backend/src/routes/videos.ts:19
- Доступ: токен (любая роль); записи на курс не требуется, любой авторизованный видит статус и ссылки любого урока.
- Вход: `:id` — UUID урока.
- Поведение: возвращает поля обработки видео. Нет урока → 404 `{"error":"Урок не найден"}`. Не-UUID → зависание.
- Таблицы: `Lesson.findUnique` с `select` (id, videoStatus, videoUrl, hlsPlaylistUrl, subtitlesVttUrl, videoError, videoS3Key).
- Ответ: `{id, videoStatus: "NONE"|"UPLOADED"|"PROCESSING"|"READY"|"FAILED", videoUrl, hlsPlaylistUrl, subtitlesVttUrl, videoError, videoS3Key}` (строки или null).
- Для переноса: по `videoError` при `READY` лежит информационная заметка конвейера (не ошибка), см. следующий маршрут; фронтенд опрашивает этот маршрут для отслеживания статуса.

### POST /v1/lessons/:id/video
- Источник: backend/src/routes/videos.ts:37
- Доступ: роли TEACHER, ADMIN (без проверки владения курсом).
- Вход: `:id` UUID урока; `multipart/form-data`, поле-файл `file` (`uploadVideoTemp` = `uploadTemp`, лимит 2 GiB, фильтра типов нет).
- Поведение: нет файла → 400 `{"error":"Файл видео не загружен"}` (проверяется ДО существования урока); урока нет → 404 `{"error":"Урок не найден"}` (временный файл удаляется). Далее: копирует файл в рабочий каталог `storage/tmp/work-{lessonId}-{Date.now()}/source{ext}` (`ext` из имени клиента, нижний регистр, по умолчанию `.mp4`), удаляет исходный временный файл, ставит `videoStatus="PROCESSING", videoError=null` и СРАЗУ отвечает 202. Затем, в том же процессе после ответа, выполняет `VideoProcessingPipeline.process` (раздел 2). Успех: `videoStatus="READY"`, `videoS3Key=sourceKey`, `videoUrl`, `hlsPlaylistUrl` (или null), `videoError=result.note` (ВСЕГДА непустая строка, даже при успехе); если получен ключ шифрования, создаётся `VideoKey`. Исключение: `videoStatus="FAILED"`, `videoError=e.message`. В `finally` рабочий каталог удаляется. Нет защиты от параллельной обработки одного урока.
- Таблицы: `Lesson.findUnique`, `Lesson.update` (PROCESSING; затем READY или FAILED), `VideoKey.create` (новая строка при каждой успешной HLS-обработке; старые не удаляются, выдача ключа берёт последнюю по `createdAt`).
- Ответ: 202 `{"status":"PROCESSING"}`.
- Для переноса: обработка выполняется внутри процесса без очереди: при рестарте сервера урок навсегда остаётся в `PROCESSING`. В Laravel: job в очереди с таймаутом, `failed()` → `FAILED`, реестр «зависших» PROCESSING; ffmpeg через Symfony Process с таймаутом. Статус `UPLOADED` кодом не используется. Ошибка записи статуса в `catch` не обработана. При повторной загрузке старые файлы `videos/{lessonId}/...` не чистятся (остатки сегментов, `source.{другое расширение}`).

### POST /v1/lessons/:id/video/subtitles/generate
- Источник: backend/src/routes/videos.ts:89
- Доступ: роли TEACHER, ADMIN.
- Вход: `:id` UUID урока; тело не используется.
- Поведение: урока нет → 404 `{"error":"Урок не найден"}`; нет `videoS3Key` → 400 `{"error":"Сначала загрузите видео"}`; исходник отсутствует в `process.cwd()/storage/{videoS3Key}` (в частности, при `STORAGE_DRIVER=s3` ВСЕГДА) → 400 `{"error":"Исходный файл недоступен локально для обработки"}`. Иначе, синхронно внутри HTTP-запроса, запускает `SubtitleWorker.generateFromVideo` (ffmpeg → mp3 → whisper, раздел 2); при успехе пишет `subtitlesVttUrl`. Ответ 200 даже если инструментов нет (`ok:false` с пояснением). Рабочий каталог `storage/tmp/subs-{lessonId}-{Date.now()}` удаляется в `finally`.
- Таблицы: `Lesson.findUnique`, `Lesson.update {subtitlesVttUrl}`.
- Ответ: `{ok: boolean (есть vttUrl), note: string, subtitlesVttUrl: string|null (новый vttUrl или прежнее значение)}`.
- Для переноса: операция может длиться много минут (whisper medium); за nginx `/v1/` без `proxy_read_timeout` (по умолчанию 60 с) клиент получит 504, хотя процесс продолжит работу. Вынести в очередь и опрашивать статус (изменение контракта) либо сохранить синхронность с большим таймаутом. Тексты `note`: «Whisper не установлен — автогенерация недоступна. Загрузите VTT-файл вручную.», «Не удалось извлечь аудио (нужен ffmpeg).», «Ошибка Whisper при распознавании.», «VTT-файл не создан.», «Субтитры сгенерированы (Whisper).».

### POST /v1/lessons/:id/video/subtitles
- Источник: backend/src/routes/videos.ts:118
- Доступ: роли TEACHER, ADMIN.
- Вход: `:id` UUID урока; `multipart/form-data`, поле-файл `file` (`uploadVtt`, лимит 8 MiB; расширение, MIME и содержимое НЕ проверяются).
- Поведение: нет файла → 400 `{"error":"VTT-файл не загружен"}` (до проверки урока); урока нет → 404 (файл удаляется). Сохраняет как `videos/{lessonId}/subtitles.vtt` (Content-Type `text/vtt`), удаляет временный файл, записывает `subtitlesVttUrl = storage.publicUrl(key)`.
- Таблицы: `Lesson.findUnique`, `Lesson.update`; хранилище.
- Ответ: полная обновлённая строка `Lesson` (все скалярные поля: id, moduleId, title, content, videoS3Key, hlsPlaylistUrl, subtitlesVttUrl, videoUrl, videoStatus, videoError, orderNum, durationLabel).
- Для переноса: ответ содержит всю строку урока (включая `content`), а не только поле субтитров; при ошибке сохранения временный файл остаётся.

### DELETE /v1/lessons/:id/video
- Источник: backend/src/routes/videos.ts:143
- Доступ: роли TEACHER, ADMIN.
- Вход: `:id` — произвольная строка из URL (UUID не проверяется, декодированное значение попадает в путь/префикс ключа).
- Поведение: СНАЧАЛА удаляет объекты `videos/{id}` (весь префикс, включая исходник, HLS, ключи, субтитры), затем удаляет все `VideoKey` урока, затем сбрасывает поля урока (`videoStatus="NONE"`, остальные видео-поля `null`). Существование урока не проверяется: для несуществующего UUID удаление файлов (ничего нет) и `VideoKey.deleteMany` проходят, `Lesson.update` бросает P2025 → зависание (ответа нет).
- Таблицы: `VideoKey.deleteMany {lessonId}`, `Lesson.update`; хранилище `deletePrefix`.
- Ответ: `{ok: true}`.
- Для переноса: НЕБЕЗОПАСНО в нынешнем виде. Для `local`: `deletePrefix` делает `fs.rmSync(path.join(storage, "videos/" + id), {recursive})` без проверки; закодированные `..` в `:id` (`%2E%2E` или `..%2F..`) по коду дают выход за пределы `storage/videos` (в пределе удаление всего `storage`); не-UUID не отсекается ДО удаления (НЕ ПРОВЕРЕНО ЗАПУСКОМ). Для `s3`: префикс без завершающего `/`, поэтому короткий `:id` (например, `a`) удалит объекты ВСЕХ уроков, чей UUID начинается с него; плюс `ListObjectsV2` читает только первую страницу (≤1000 объектов), при 4-секундных сегментах длинное видео удаляется не целиком. При переносе: валидировать `:id` как UUID, проверять существование урока до любых операций, учитывать пагинацию S3.

### GET /v1/media/capabilities
- Источник: backend/src/routes/videos.ts:166
- Доступ: токен (любая роль).
- Вход: нет.
- Поведение: проверяет наличие инструментов запуском `ffmpeg -version` и `whisper --help` (успех = код выхода 0), параллельно. Побочных эффектов нет.
- Таблицы: нет.
- Ответ: `{driver: process.env.STORAGE_DRIVER || "local" (строка как есть), ffmpeg: boolean, whisper: boolean, nonce: 8 hex-символов (crypto.randomBytes(4))}`.
- Для переноса: назначение `nonce` по коду не ясно (вероятно, защита от кеширования ответа). `driver` возвращает сырое значение переменной (при мусорном значении драйвер реально «local», а ответ покажет мусор). В образе `Dockerfile.backend` (node:20-alpine) ffmpeg и whisper НЕ установлены, значит, в Docker оба `false`.

---

## 1. WebSocket-хаб (backend/src/services/webinarHub.ts)

Назначение: чат вебинара, присутствие, поднятая рука, передача слова, модерация. Подключается к тому же HTTP-серверу (`createWebinarHub(server)`, app.ts:73, webinarHub.ts:325). Библиотеки: `ws` 8.22.0 (`WebSocketServer({server, path: "/ws"})`), `ioredis` 5.11.1 (необязательный fan-out), `jsonwebtoken`.

### 1.1 Подключение и аутентификация

- URL: `ws(s)://<хост>/ws`, без параметров запроса. Сервер отвечает только на апгрейд по пути `/ws` (сравнение pathname точное, строка запроса допускается; остальные пути `ws` отклоняет 400). Фронтенд: `new WebSocket(`${ws|wss}://${location.host}/ws`)` (WebinarChat.tsx:62), nginx проксирует `/ws` с `Upgrade` и `proxy_read_timeout 3600s` (nginx.conf).
- На уровне рукопожатия НЕТ ни аутентификации, ни проверки `Origin` (CORS_ORIGIN к WS не применяется), ни лимита подключений, ни `maxPayload` (по умолчанию `ws` 8.x = 100 MiB), ни ping/pong, ни idle-таймаута. Бинарные и текстовые кадры обрабатываются одинаково (`JSON.parse(String(raw))`).
- Аутентификация происходит только в сообщении `join` (`identify`, строка 147): если есть `token`, он проверяется `jwt.verify(token, JWT_SECRET || "")` (при пустом секрете verify бросает исключение, и все становятся гостями); из БД читается пользователь по `payload.id`, и `userId`, `name = fullName`, `role` берутся ИЗ БД (подделать роль через подпись нельзя, тест «подделать роль через токен нельзя»). Принимаются любые валидные токены того же секрета, включая pending-2FA. Токен невалиден или пользователь не найден → гость: `name = String(msg.name || "Гость").trim().slice(0,80) || "Гость"`, `role = "STUDENT"`, `userId` не задан.
- Доступа к комнате по записи на курс НЕТ: любой (даже без токена, как гость) может войти в любую комнату, зная строку `roomName`. `roomName` раскрывается в `GET /v1/webinars` всем авторизованным (маршрут 1). Проверки, что комната существует как вебинар, нет (произвольная строка создаёт комнату). `isLive` не проверяется.
- Статус модератора: `role === "TEACHER" || role === "ADMIN"` (глобально по роли из БД, а не «ведущий этого вебинара»): любой преподаватель модерирует любой вебинар. Роль фиксируется при `join`, дальнейшие смены роли не учитываются.

### 1.2 Состояние сокета и комнаты

Поля сокета: `seq` (`"s" + ++seqCounter`, уникален только внутри процесса), `room`, `name`, `role`, `userId`, `stamps[]` (метки времени для лимита частоты). Один сокет состоит максимум в одной комнате: `join` в другую комнату сначала выполняет `leaveRoom` (с рассылкой `presence` в старую комнату). Один пользователь может держать несколько сокетов (в `presence` по записи на сокет).

Идентификатор для модерации и рук: `identity(socket) = userId || name || "Гость"` (для зарегистрированного — UUID, для гостя — введённое имя; гость обходит бан сменой имени).

### 1.3 Протокол: клиент → сервер (JSON-текст)

Общие правила: JSON-ошибка, не-строковый или пустой `room`, неизвестный `type` игнорируются молча (без ответа). `room` усекается до 255 символов. Сообщения одного сокета обрабатываются конкурентно (`void handleMessage`), порядок обработки не гарантирован (сообщение сразу за `join` может быть обработано раньше завершения `join` и отброшено).

| type | Поля | Поведение |
|---|---|---|
| `join` | `room`, `token?` (JWT), `name?` | см. 1.1. Порядок: определить личность → если `banned[room]` содержит `userId||name`: сервер шлёт отправителю `error` «Вы отключены от чата этим вебинаром.» и выходит (прежняя комната НЕ покидается) → `leaveRoom` из прежней комнаты → если не модератор и в комнате уже ≥ 500 сокетов: `error` «Комната заполнена (лимит 500 участников).» (прежняя комната к этому моменту уже покинута) → добавление в комнату → всем в комнате `presence` → отправителю `roster`. |
| `message` | `room`, `text` | молча игнорируется, если сокет не в этой комнате. Затем по порядку: бан → `error` «Вы отключены от чата.»; mute → `error` «Вы приглушены ведущим.»; лимит частоты (скользящее окно, 6 сообщений за 10 000 мс на сокет; считаются и пустые) → `error` «Слишком часто. Подождите немного.»; `text = String(msg.text || "").trim().slice(0, 2000)`, пустой — молча игнорируется. Если `room` соответствует вебинару (`Webinar.roomName`), сообщение пишется в БД (`WebinarMessage.create {webinarId, userId|null, authorName, role, text}`, ошибка записи глотается); затем всем в комнате (включая отправителя) уходит `chat`. |
| `typing` | `room` | если сокет в комнате: всем, кроме отправителя (`exceptId = socket.seq`), уходит `typing`. Не ограничивается лимитом, не проверяет mute. |
| `hand` | `room` | переключатель: добавляет/убирает `identity` в `hands[room]`; всем `hand`, затем `presence` (с обновлённым списком рук). |
| `floor` | `room`, `target` | только модератор (иначе `error` «Передавать слово может только ведущий.»); `target` усекается до 80; пустой — игнор; убирает `target` из `hands[room]`, всем `floor`, затем `presence`. Принадлежность отправителя комнате `room` НЕ проверяется. |
| `mod` | `room`, `action`, `target?`, `messageId?` | только модератор (иначе `error` «Нет прав модератора.»). Принадлежность отправителя комнате `room` НЕ проверяется (модератор может модерировать комнату, где не состоит). `action` ∈ `delete`, `mute`, `unmute`, `ban`, `unban`; прочее — молча игнорируется. |

Детали `mod`:
- `delete`: нужен `messageId` и чтобы комната была вебинарной; `WebinarMessage.updateMany {id: messageId, webinarId}` → `deletedAt = now()`; затем всем `mod`-событие (рассылается независимо от того, нашлась ли строка). Не-UUID `messageId` → ошибка Prisma внутри async-обработчика без перехвата → только запись в лог через `unhandledRejection`.
- `mute`/`ban`: `target` (≤80 символов, `userId` или имя гостя) добавляется в `muted[room]`/`banned[room]` (в память процесса); `unmute`/`unban` удаляют. Существование `target` не проверяется; можно приглушить самого себя или другого модератора. Бан НЕ отключает сокет и не выкидывает из комнаты: забаненный остаётся в `rooms`, получает все рассылки, но не может писать (`error`) и не сможет повторно выполнить `join`.
- Ответ на успех: рассылка `mod` всем в комнате (включая модератора).

### 1.4 Протокол: сервер → клиент

| type | Поля | Кому и когда |
|---|---|---|
| `presence` | `room`, `count` (число сокетов), `users: [{id?, name, role}]` (по записи на сокет; `id` у гостя отсутствует), `hands: [identity]` | всем в комнате при `join`, выходе (`close`/`error`/смене комнаты), `hand`, `floor` |
| `roster` | `room`, `online`, `muted: [identity]`, `banned: [identity]`, `hands: [identity]` | только вошедшему сокету, после успешного `join` (видят все, не только модераторы) |
| `chat` | `room`, `id?` (UUID записи БД; отсутствует, если комната не вебинарная или запись не удалась), `from`, `role`, `text`, `at` (ISO-время сервера в момент рассылки, не `createdAt` из БД) | всем в комнате, включая отправителя |
| `typing` | `room`, `from` (имя) | всем в комнате, кроме отправителя |
| `hand` | `room`, `from` (identity: userId или имя гостя, НЕ отображаемое имя), `raised: boolean` | всем в комнате |
| `floor` | `room`, `to` (target), `by` (имя модератора) | всем в комнате |
| `mod` | `room`, `action`, `target` (для mute/unmute/ban/unban), `messageId` (для delete), `by` (имя модератора) | всем в комнате |
| `error` | `room`, `text` | только отправителю: тексты из таблицы 1.3 |

Какие сообщения реально использует фронтенд (WebinarChat.tsx): `join`, `message`, `mod` (mute/unmute/ban/delete); принимает `chat`, `presence`, `roster` (только поле `muted`), `error`, `mod`. `typing`, `hand`, `floor`, `unban` в UI не используются, но реализованы в хабе и покрыты тестами (`tests/webinarHub.test.ts`: присутствие, роль из БД, чат с сохранением, гость, изоляция комнат, typing, лимит 6/10 с (10 отправлено → 6 доставлено, 4 ошибки), mute/unmute, ban/unban, delete, руки, floor). Эти тесты — готовая спецификация для проверки порта. Фронтенд после обрыва не переподключается и `join` повторно не шлёт.

### 1.5 Где хранится состояние

| Что | Где | Жизненный цикл |
|---|---|---|
| Комнаты и сокеты (`rooms: Map<room, Set<Socket>>`) | память процесса | пустая комната удаляется при выходе последнего сокета |
| `muted`, `banned` (`Map<room, Set<identity>>`) | память процесса | не очищаются никогда (утечка), теряются при рестарте; в БД и Redis не пишутся |
| `hands` | память процесса | убираются при выходе участника и при `floor` |
| `webinarByRoom` (кеш `roomName → webinarId|null`) | память процесса | не инвалидируется: если к комнате подключились ДО создания вебинара, `null` кешируется навсегда (до рестарта), и чат этой комнаты не сохраняется в БД |
| История чата, мягкое удаление | БД: `WebinarMessage` | постоянно |
| Посещаемость | НЕ в хабе: только HTTP `POST /v1/webinars/:id/attendance` (heartbeat каждые 30 с) и `/attendance/leave` | БД: `WebinarAttendance` |
| Redis | только pub/sub-канал `skillup:ws:fanout`; никакое состояние в Redis не хранится | см. 1.6 |

Heartbeat/посещаемость: на уровне WebSocket heartbeat нет (ни ping/pong, ни таймаутов, мёртвые TCP-соединения закроются только по TCP/nginx; тихий чат разорвёт nginx через 3600 с простоя). Посещаемость хаб не обновляет.

### 1.6 Лимиты

| Лимит | Значение | Примечание |
|---|---|---|
| Сокетов в комнате | 500 (`MAX_ROOM`) | только для не-модераторов; считается на процесс (в многопроцессной схеме лимит на инстанс) |
| Длина текста | 2000 символов (`MAX_TEXT`), после `trim` | |
| Частота сообщений | 6 за 10 с (`RATE_LIMIT`, `RATE_WINDOW_MS`) на СОКЕТ | несколько сокетов одного пользователя обходят лимит; `typing`/`hand` не лимитируются |
| Имя гостя/target | 80 символов (`MAX_NAME`) | |
| Название комнаты | 255 символов | число комнат и сокетов не ограничено |
| Размер кадра | 100 MiB (умолчание `ws`) | не настроен |

### 1.7 Fan-out и поведение без Redis

- Все групповые события идут через `deliver(room, payload, exceptId?)` (строка 81). Прямые ответы (`roster`, `error`) — `send(socket, ...)` без fan-out.
- `REDIS_URL` не задан или пуст (в тестах `vitest.config.ts` ставит `REDIS_URL: ""`): Redis-клиенты не создаются, `deliver` вызывает `broadcastLocal`, то есть рассылка только сокетам этого процесса. Единственный рабочий режим, покрытый тестами.
- `REDIS_URL` задан (строки 43-68): два клиента `ioredis` (`pub`, `sub`) с `lazyConnect: true`, `maxRetriesPerRequest: 1`, `enableOfflineQueue: false`, `retryStrategy: () => null` (одна попытка подключения, без переподключений; события `error` подавлены). `deliver`: если `pub.status === "ready"`, в канал публикуется `{room, payload, exceptId}`, при ошибке публикации — локальная рассылка; если Redis не готов или недоступен — локальная. Подписчик на сообщение вызывает `broadcastLocal(room, payload, exceptId)`.
- ВЕРОЯТНЫЕ ДЕФЕКТЫ режима Redis (из кода; НЕ ПРОВЕРЕНО ЗАПУСКОМ, в `docker-compose.yml` `REDIS_URL` задан, тесты идут без Redis):
  1. `sub.subscribe(CHANNEL)` вызывается сразу после неожидаемого `sub.connect()` при `enableOfflineQueue: false`; по исходникам ioredis 5.11.1 (`Redis.js:356-377`, `StandaloneConnector.js:44`: поток создаётся асинхронно) команда отклоняется «Stream isn't writeable...», а `.catch(() => undefined)` это скрывает. Если так, подписки нет, и при готовом `pub` сообщение публикуется, но никто (включая тот же процесс) его не доставляет сокетам: чат молчит.
  2. Состояние `muted`/`banned`/`hands` меняется локально только на инстансе модератора; подписчик лишь пересылает событие сокетам, состояние на других инстансах не обновляется (комментарий в коде утверждает обратное).
  3. `presence` строится только из сокетов ЭТОГО инстанса и рассылается всем: при нескольких инстансах список и `count` неполные и скачут в зависимости от того, кто отправил.
  4. `exceptId` — это `seq` вида `s123`, уникальный лишь в процессе: на других инстансах `typing` будет скрыт у сокета с тем же `seq`. `INSTANCE_ID` объявлен, но нигде не используется.
  5. После обрыва соединения Redis не восстанавливается до рестарта (`retryStrategy: () => null`); тогда рассылка идёт локально.
- Для переноса: состояние в памяти процесса означает, что реализация должна работать в долгоживущем процессе (Swoole/Reverb/ReactPHP и т.п.) либо хранить mute/ban/hands/rooms во внешнем хранилище. Фронтенд говорит на «сыром» JSON поверх `/ws` (не на протоколе Pusher/Laravel Echo): либо сохранить этот эндпоинт и протокол, либо менять фронтенд. Правила доступа к комнате (1.1) и «модератор = любой преподаватель» — текущее поведение; стоит решить заранее, воспроизводить или ужесточать.

---

## 2. Видео: конвейер, субтитры, хранилище, загрузки, статика

### 2.1 Конвейер (backend/src/services/videoPipeline.ts)

`VideoProcessingPipeline.process(lessonId, sourcePath, workRoot)` (строка 30), вызывается из `POST /v1/lessons/:id/video` в процессе API (не в отдельном воркере, не через очередь).

1. `sourceKey = "videos/{lessonId}/" + basename(sourcePath)` (то есть `videos/{lessonId}/source.{ext}`); `storage.saveFile(sourceKey, sourcePath)` БЕЗ content type (для S3 `ContentType` не задаётся); `videoUrl = storage.publicUrl(sourceKey)`.
2. `ffmpegAvailable()`: `ffmpeg -version`, успех = код выхода 0 (`execFile`, `maxBuffer` 64 MiB, `windowsHide`, таймаута нет). Нет ffmpeg → результат `mode:"original"`, без `hlsPlaylistUrl` и ключа, заметка «ffmpeg не установлен — видео доступно в исходном формате без HLS и DRM.».
3. Иначе: каталог `{workRoot}/hls`; ключ `crypto.randomBytes(16)` → `keyHex` (32 hex-символа); файл `enc.key` (сырые 16 байт); файл `enc.keyinfo` из трёх строк (разделитель `\n`, без завершающего): URI ключа `{API_PUBLIC_URL || "http://localhost:5000"}/v1/videos/key/{lessonId}`, путь к `enc.key`, IV = тот же `keyHex` (один IV, равный ключу, на все сегменты: криптографически слабое решение).
4. Команда: `ffmpeg -y -i <source> -c:v libx264 -crf 21 -preset fast -c:a aac -b:a 128k -hls_time 4 -hls_playlist_type vod -hls_key_info_file <enc.keyinfo> -hls_segment_filename <hls>/segment_%03d.ts <hls>/index.m3u8`. Один вариант качества (без ABR-лестницы и масштабирования), сегменты MPEG-TS по 4 с, AES-128 (весь сегмент) с ключом по URI из `keyinfo`; длительность ролика, миниатюры, `ffprobe` не извлекаются (`Lesson.durationLabel` конвейер не заполняет).
5. Ошибка ffmpeg: результат `mode:"original"` с заметкой `Ошибка ffmpeg: {первые 300 символов stderr}`; урок при этом получает `READY` (не FAILED), а заметка уходит в `videoError`.
6. Успех: `storage.saveDirectory("videos/{lessonId}/hls", outDir)` загружает ВСЕ файлы каталога: `index.m3u8`, `segment_NNN.ts`, а также `enc.key` и `enc.keyinfo` (сырой ключ и файл с ключом/IV лежат рядом с сегментами). Результат: `mode:"hls"`, `hlsPlaylistUrl = publicUrl("videos/{lessonId}/hls/index.m3u8")`, `keyHex`, заметка «HLS-транскодинг завершён (шифрование AES-128).».
7. После конвейера вызывающий код пишет `VideoKey {lessonId, keyHex}`.

Раздача ключа плеера: `GET /v1/videos/key/:lessonId` (api.ts:373, не в охвате, но неразрывно связан): токен; 404 «Видео не найдено» (нет урока); разрешено ЛЮБОМУ TEACHER/ADMIN (комментарий говорит «собственного курса», код этого не проверяет) или студенту с `Enrollment` на курс (иначе 403 «Ключ для этого видео выдан не вам»); 404 «Ключ не найден»; `VideoKey.findFirst {lessonId} orderBy createdAt desc`; ответ — 16 сырых байт, `Content-Type: application/octet-stream` (`Buffer.from(keyHex, "hex")`). Маршрут смонтирован в `apiRouter` (после `videosRouter`), конфликта путей нет.

Клиентская часть (VideoPlayer.tsx:22-31): hls.js добавляет `Authorization: Bearer <skillup_token>` (и `withCredentials`) только к запросам того же origin, что и URL плейлиста. URI ключа задаётся абсолютным `API_PUBLIC_URL`; если origin плейлиста (страница фронтенда для `local`, адрес MinIO для `s3`) не совпадает с origin `API_PUBLIC_URL`, к запросу ключа токен не добавляется, и ключ вернёт 401. Следовательно, `API_PUBLIC_URL` должен совпадать с origin, с которого открывается плейлист; иначе воспроизведение HLS не работает (по коду, НЕ ПРОВЕРЕНО ЗАПУСКОМ). URI ключа «зашит» в `index.m3u8` на момент транскодинга: смена `API_PUBLIC_URL` ломает уже обработанные видео.

Состояния и гонки: статусы `PROCESSING → READY | FAILED`; параллельные загрузки одного урока пишут в одни и те же ключи `videos/{lessonId}/hls/*` и создают по строке `VideoKey`: выдаваться будет «последний по `createdAt`» ключ, а сегменты могут принадлежать другой обработке (неплеабельное видео). Удаление `DELETE /v1/lessons/:id/video` см. выше.

### 2.2 Субтитры (backend/src/workers/subtitleWorker.ts)

Это не фоновый воркер, а класс со статическими методами, вызываемый из HTTP-обработчика (процесса «воркеров» в проекте нет, см. раздел 4).
- `whisperAvailable()`: `whisper --help`, успех = код выхода 0.
- `generateFromVideo(lessonId, sourcePath, workRoot)`: нет whisper → заметка «Whisper не установлен — автогенерация недоступна. Загрузите VTT-файл вручную.». Иначе: `ffmpeg -y -i <source> -vn -acodec libmp3lame -q:a 4 {workRoot}/audio.mp3` (ошибка → «Не удалось извлечь аудио (нужен ffmpeg).»); затем `whisper {audio} --model medium --language Russian --output_format vtt --output_dir {workRoot}/subs` (ошибка → «Ошибка Whisper при распознавании.»); берётся первый найденный `*.vtt` в `subs` (нет → «VTT-файл не создан.»); сохраняется в `videos/{lessonId}/subtitles.vtt` с `text/vtt`; результат `{vttUrl: publicUrl(key), note: "Субтитры сгенерированы (Whisper)."}`. Модель и язык зашиты в коде. Запуск синхронный, внутри запроса, таймаутов нет. Работает только с локальным хранилищем (исходник читается из `process.cwd()/storage/{videoS3Key}`).
- Ручная загрузка VTT: маршрут 18 (тот же ключ `videos/{lessonId}/subtitles.vtt`, перезаписывает автосгенерированный).

### 2.3 Хранилище (backend/src/services/storage.ts)

Единый интерфейс `StorageDriver` (строки 4-11): `saveBuffer(key, data, contentType?)`, `saveFile(key, filePath, contentType?)`, `saveDirectory(prefix, dirPath) → string[]` (список ключей), `deleteKey(key)`, `deletePrefix(prefix)`, `publicUrl(key)`. Драйвер выбирается ОДИН раз при импорте модуля: `STORAGE_DRIVER === "s3"` → S3, любое другое значение (включая пустое и опечатки) → local. Раздача файлов самим драйвером не реализована, только запись/удаление/формирование ссылки.

Карта ключей (кто что пишет): `videos/{lessonId}/source.{ext}`, `videos/{lessonId}/hls/{index.m3u8, segment_NNN.ts, enc.key, enc.keyinfo}`, `videos/{lessonId}/subtitles.vtt` (этот охват); `recordings/{webinarId}.{ext}` (этот охват); `materials/*` (materials.ts) и `submissions/*` (assignments.ts) — через драйвер; сертификаты `certs/{userId}-{courseId}.pdf` (api.ts:342) пишутся напрямую на диск `process.cwd()/storage/certs`, мимо драйвера (в БД `/storage/certs/...`), и в режиме S3 остаются локальными.

**LocalDriver** (строки 16-61): корень `process.cwd()/storage` (при запуске из `backend/` это `backend/storage`; в Docker-образе `/app/storage`, не вынесен в том). Операции: `saveBuffer` — `mkdir -p` + `writeFileSync`; `saveFile` — `mkdir -p` + `copyFileSync` (contentType игнорируется); `saveDirectory` — рекурсивный обход и копирование в `{prefix}/{относительный путь}`; `deleteKey` — `rmSync(force)`, если существует; `deletePrefix` — рекурсивный `rmSync` каталога `join(root, prefix)`; `publicUrl(key) = "/storage/" + key` (относительный URL, без кодирования). Защиты от выхода за корень (`..`) в `abs()` нет.

**S3Driver** (строки 64-125, `@aws-sdk/client-s3` подгружается через `require` лениво): `Bucket = S3_BUCKET || "skillup"`, `region = S3_REGION || "us-east-1"`, `endpoint = S3_ENDPOINT`, `forcePathStyle = (S3_FORCE_PATH_STYLE || "true") === "true"`, `credentials = {S3_ACCESS_KEY || "", S3_SECRET_KEY || ""}`. `saveBuffer`/`saveFile` — `PutObjectCommand` (файл потоком с `ContentLength`, без multipart, `ContentType` только если передан); `saveDirectory` — последовательная загрузка файлов; `deleteKey` — `DeleteObjectCommand`; `deletePrefix` — `ListObjectsV2Command {Prefix}` (только первая страница ≤1000 ключей, без `ContinuationToken`) + `DeleteObjectsCommand`; `publicUrl(key) = (S3_PUBLIC_URL || S3_ENDPOINT + "/" + bucket)` без завершающего `/` + `"/" + key`. Подписанных (presigned) ссылок и ACL нет: расчёт на публичный бакет. В `docker-compose.yml` бакет открывается анонимно (`mc anonymous set download local/skillup`), то есть любые видео, записи, материалы, `enc.key`/`enc.keyinfo` доступны по прямой ссылке без авторизации.
Плейлист и сегменты загружаются без `ContentType`.

### 2.4 Загрузки (backend/src/middleware/upload.ts)

`multer` 1.4.5-lts.1, `diskStorage`; временный каталог `process.cwd()/storage/tmp` (создаётся при импорте модуля). Имя временного файла: `{Date.now()}-{originalname}`, где в `originalname` любой символ вне `[a-zA-Z0-9._-]` заменён на `_` (кириллица становится подчёркиваниями). Фильтра по типу нет, только лимит `fileSize`:

| Загрузчик | Лимит | Где используется (в охвате) |
|---|---|---|
| `uploadTemp` = `uploadVideoTemp` | 2 GiB | `POST /v1/lessons/:id/video` |
| `uploadMaterial` | 512 MiB | materials.ts (вне охвата) |
| `uploadSubmission` | 128 MiB | assignments.ts (вне охвата) |
| `uploadVtt` | 8 MiB | `POST /v1/lessons/:id/video/subtitles` |
| `uploadRecording` | 4 GiB | `POST /v1/webinars/:id/recording` |

Остальное: временные файлы удаляются вручную только по ходу успешных/предусмотренных веток (при сбое остаются в `storage/tmp`, сборщика нет); ошибки multer → 500 (см. «Общее»); неиспользуемые экспорты `getUploadedFile`, тип `UploadedFile`. `nginx.conf`: `client_max_body_size 2g` на весь сервер (меньше лимита записи вебинара 4 GiB).

### 2.5 Статическая раздача /storage и её права (app.ts:26-42)

Мидлвар на `/storage` (регистрируется до всех роутеров):
- пути, начинающиеся с `/certificates/` или `/certs/` (относительно `/storage`), отдаются ПУБЛИЧНО через `express.static(process.cwd()/storage)` (для проверки сертификата по коду);
- для остальных путей: нет заголовка `Authorization` (берётся второе слово после пробела) → 401 `{"error":"Доступ к файлам разрешён только авторизованным пользователям (просмотр HLS/DRM)"}`; токен есть → вызывается `authenticateToken` (невалидный → 403 «Недействительный токен», валидный → `next()`).
- ВАЖНО: после успешной проверки токена `next()` не ведёт ни в какой обработчик отдачи файла (`express.static` вызывается только в ветке сертификатов), поэтому авторизованные запросы к `/storage/videos/...`, `/storage/recordings/...`, `/storage/materials/...`, `/storage/submissions/...` проваливаются в стандартный Express-404 (HTML «Cannot GET ...»). По коду локальная раздача видео, записей, материалов не работает (README утверждает обратное; НЕ ПРОВЕРЕНО ЗАПУСКОМ). В режиме `s3` `/storage` не используется: ссылки ведут напрямую в бакет, без проверки прав.
- Проверка прав здесь только «валидный токен» (без привязки к курсу/записи): любой авторизованный получил бы любой файл, если бы раздача была реализована. Раздача `express.static` (для сертификатов): стандартные настройки (ETag, Range, игнор dotfiles, защита от `..`).
- Для переноса: решить целевую схему (подписанные временные URL, `X-Accel-Redirect`/`X-Sendfile`, `Storage::response`). Если нужно воспроизвести документированное поведение, а не фактическое, раздачу видео/записей с проверкой записи на курс придётся делать заново.

---

## 3. Jitsi (backend/src/services/jitsiService.ts)

`JitsiWebinarManager.generateWebinarToken(user {id, name, email}, roomName, isModerator)` (строки 7-35), используется только в `GET /v1/webinars/:id/token`. Подпись: `jwt.sign(payload, APP_SECRET)` без опций → HS256, заголовок `{alg:"HS256", typ:"JWT"}`; библиотека добавляет `iat` (текущее время).

Секреты читаются при загрузке класса (статические поля): `APP_ID = JITSI_APP_ID || "skillup_edu"`, `APP_SECRET = JITSI_APP_SECRET || "jitsi_secret_key"`.

Поля payload:

| Поле | Значение |
|---|---|
| `context.user.id` | `user.id` (UUID) |
| `context.user.name` | `User.fullName` |
| `context.user.email` | `User.email` |
| `context.user.avatar` | `""` |
| `context.features.recording` | строка `"true"` если модератор, иначе `"false"` |
| `context.features.livestreaming` | всегда строка `"true"` |
| `context.features.screenSharing` | строка `"true"` если модератор, иначе `"false"` |
| `aud` | `"jitsi"` |
| `iss` | `APP_ID` |
| `sub` | `JITSI_DOMAIN || "meet.jit.si"` |
| `room` | `Webinar.roomName` |
| `moderator` | boolean `isModerator` (на верхнем уровне, не в `context.user`) |
| `exp` | `floor(now/1000) + 4*3600` (4 часа) |
| `iat` | добавляется `jsonwebtoken` автоматически |

Для переноса: значения `features.*` — СТРОКИ, не булевы. Булев `moderator` лежит в корне payload; в документации Jitsi признак модератора обычно задаётся в `context.user` (`moderator`/`affiliation`), соответствие конфигурации Jitsi по коду не проверяется — переносить дословно. Публичный `meet.jit.si` не знает `JITSI_APP_SECRET`, токен имеет смысл только для собственного Jitsi с JWT-аутентификацией (внешнее знание, в коде не проверяется). В `docker-compose.yml` не заданы `JITSI_APP_ID`/`JITSI_APP_SECRET`: работают значения по умолчанию.

---

## 4. Каркас: backend/src/app.ts и backend/src/index.ts

### 4.1 app.ts (`createApp`, `createServer`)

Порядок middleware и монтирования (строки 22-68):
1. `import "dotenv/config"` (загрузка `.env` из CWD при импорте).
2. `cors({origin: CORS_ORIGIN || "http://localhost:5173", credentials: true})`: один разрешённый origin; методы и заголовки по умолчанию пакета `cors` (preflight `OPTIONS` отвечает 204, разрешённые заголовки отражаются из запроса).
3. `express.json({limit: "10mb"})`: только JSON; urlencoded-парсера нет; multipart разбирает multer на уровне маршрута. Ошибка разбора JSON и превышение 10 MB идут в общий обработчик и становятся 500 (а не 400/413).
4. Мидлвар `/storage` (раздел 2.5).
5. `/v1/auth` → `authRouter`.
6. На префиксе `/v1` по очереди: `assignmentsRouter`, `materialsRouter`, `videosRouter`, `notificationsRouter`, `webinarsRouter`, `eventsRouter`, `labRouter`, `ratingRouter`, `dashboardRouter`.
7. `/v1/admin` → `adminRouter` (внутри `adminRouter.use(authenticateToken, requireRole(["ADMIN"]))`, admin.ts:32).
8. `/v1` → `apiRouter` (последним).
9. Общий обработчик ошибок (4 аргумента): логирует `[api] необработанная ошибка в маршруте: {message}`; если заголовки уже отправлены — `next(err)`; иначе 500 `{"error":"Внутренняя ошибка сервера"}` (`err.status`/тип ошибки игнорируются). Ловит только ошибки, дошедшие до `next(err)`: синхронные исключения, ошибки multer/body-parser, обёрнутые `safe()` обработчики; необёрнутые async-обработчики (в том числе все в `webinars.ts` и `videos.ts`) сюда не попадают.
10. `GET /health` → `{status:"ok", latencyMs: 1}` (константа, без проверки БД; не под `/v1`; без токена; используется healthcheck в `docker-compose.yml`).
Прочее: общий JSON-обработчика 404 нет (Express по умолчанию отвечает HTML «Cannot GET ...»); нет helmet, rate-limit, сжатия, access-логов, `trust proxy`. Аутентификация подключается на уровне маршрутов, а не глобально (кроме admin-роутера).

`createServer()` (строки 71-75): `http.createServer(createApp())` + `createWebinarHub(server)` (WS на `/ws`). Таймауты HTTP-сервера не настроены: действуют умолчания Node (в Node 20 — `requestTimeout` 300 с на получение запроса, что ограничивает очень долгие загрузки на 2-4 GiB; умолчания рантайма, не код проекта).

### 4.2 index.ts

- `import "dotenv/config"`; `createServer()`; `port = Number(PORT || 5000)`; `server.listen(port)` (все интерфейсы), лог `SkillUp API on :{port}`.
- `process.on("unhandledRejection")`: логирует `[api] unhandledRejection: {message}` и ПРОДОЛЖАЕТ работу (это и есть причина «зависания» запросов при необработанных async-ошибках).
- `process.on("uncaughtException")`: логирует `[api] uncaughtException: ...` и тоже продолжает работу (процесс не завершается).
- Graceful shutdown: только `SIGINT` → `await prisma.$disconnect()` → `process.exit(0)`. `SIGTERM` не обрабатывается (`docker stop` отправляет SIGTERM; в образе процесс запускается как `sh -c "... && node dist/index.js"`); HTTP-сервер, WebSocket-соединения и Redis-клиенты не закрываются; идущая обработка видео и временные каталоги не дожидаются.
- Запуск воркеров: НЕТ. Нет очередей, cron, фоновых потоков; тяжёлые операции (ffmpeg, whisper) выполняются внутри процесса API по запросу. В продакшен-образе: `npx prisma db push --skip-generate && (node dist/seed.js || true) && node dist/index.js` (Dockerfile.backend).

---

## 5. Переменные окружения бэкенда

Полный `grep process.env` по `backend/src`. Файл `.env` грузится `dotenv/config` в `app.ts`, `index.ts`, `seed.ts`, `seedContent.ts`.

| Переменная | Где читается | Назначение | Значение по умолчанию |
|---|---|---|---|
| `PORT` | index.ts:6 | порт HTTP/WS | `5000` |
| `CORS_ORIGIN` | app.ts:24 | единственный разрешённый origin CORS | `http://localhost:5173` |
| `JWT_SECRET` | middleware/auth.ts:17, routes/auth.ts:14,46,65, services/webinarHub.ts:150, services/quizPublic.ts:17 (запасной) | подпись и проверка пользовательских JWT (в т.ч. токен WS и pending-2FA); в `auth.ts` приводится `as string` | нет (при отсутствии `jwt.sign/verify` бросают исключение; в хабе используется `|| ""`, и все становятся гостями) |
| `QUIZ_ID_SECRET` | services/quizPublic.ts:17 | секрет публичных идентификаторов тестов (цепочка `QUIZ_ID_SECRET → JWT_SECRET → константа`), вне охвата | `JWT_SECRET`, затем `"skillup-dev-quiz-secret"` |
| `DATABASE_URL` | НЕ читается кодом; `prisma/schema.prisma:7` (`env("DATABASE_URL")`) | строка подключения PostgreSQL для Prisma; тесты подменяют (`tests/globalSetup.ts`, `testDatabase.ts` + `TEST_DATABASE_URL`) | нет |
| `REDIS_URL` | services/webinarHub.ts:43,48,49 | Redis для pub/sub-fan-out WebSocket; пусто/не задано = только локальная рассылка | нет (Redis выключен) |
| `STORAGE_DRIVER` | services/storage.ts:128, routes/videos.ts:172 | `s3` включает S3, иначе local | `local` |
| `S3_ENDPOINT` | services/storage.ts:74,122 | адрес S3/MinIO; часть публичного URL, если нет `S3_PUBLIC_URL` | нет (`undefined`) |
| `S3_REGION` | services/storage.ts:73 | регион S3 | `us-east-1` |
| `S3_BUCKET` | services/storage.ts:66 | имя бакета | `skillup` |
| `S3_ACCESS_KEY` | services/storage.ts:77 | ключ доступа S3 | пустая строка |
| `S3_SECRET_KEY` | services/storage.ts:78 | секретный ключ S3 | пустая строка |
| `S3_FORCE_PATH_STYLE` | services/storage.ts:75 | path-style адресация (истина только при строке `"true"`) | `"true"` |
| `S3_PUBLIC_URL` | services/storage.ts:122 | база публичных ссылок на объекты | `{S3_ENDPOINT}/{bucket}` |
| `API_PUBLIC_URL` | services/videoPipeline.ts:51 | базовый URL API, зашиваемый в HLS-плейлист как URI ключа AES-128 | `http://localhost:5000` |
| `JITSI_DOMAIN` | routes/webinars.ts:120, services/jitsiService.ts:28 | домен Jitsi (`domain` в ответе токена, `sub` в JWT) | `meet.jit.si` |
| `JITSI_APP_ID` | services/jitsiService.ts:4 | `iss` в Jitsi-JWT | `skillup_edu` |
| `JITSI_APP_SECRET` | services/jitsiService.ts:5 | секрет подписи Jitsi-JWT | `jitsi_secret_key` |

Не переменные окружения, но влияют: `process.cwd()` (корень `storage`, временные каталоги), `PATH` (поиск `ffmpeg` и `whisper` для `execFile`), `process.pid` (`INSTANCE_ID` хаба, не используется). `NODE_ENV=production` выставлен в `Dockerfile.backend`, кодом проекта не читается. `.env.example` не содержит `QUIZ_ID_SECRET`.

---

## 6. Сводка находок, важных для переноса

Безопасность и доступ:
1. `/storage`: авторизованная раздача видео, записей, материалов не реализована (раздел 2.5); сертификаты публичны; в S3-режиме бакет публичный.
2. `enc.key` и `enc.keyinfo` загружаются в хранилище вместе с сегментами; IV равен ключу и един для всех сегментов; ключ в БД открытым текстом.
3. Ключ HLS выдаётся любому TEACHER/ADMIN и любому записанному студенту (api.ts:373), а не «владельцу урока».
4. WebSocket: нет проверки доступа к комнате; `roomName` виден всем в `GET /v1/webinars`; модератор = любой преподаватель/админ; `mod`/`floor` не проверяют членство в комнате; бан не отключает сокет.
5. Нет проверок владения: создание вебинара для любого курса, `live`, загрузка/удаление видео и субтитров любого урока.
6. `DELETE /v1/lessons/:id/video`: удаление до проверки; возможный выход за каталог (local) и удаление по префиксу без `/` (S3).
7. Токен pending-2FA принимается API и WS.

Надёжность и поведение:
8. Необёрнутые async-обработчики: любые ошибки БД и невалидные UUID → запрос без ответа (в Laravel это станет 404/422/500, то есть осознанное отличие).
9. Видео и субтитры обрабатываются внутри HTTP-процесса, без очереди, таймаутов и восстановления после рестарта.
10. Режим Redis, вероятно, нерабочий (подписка не выполняется), состояние модерации и `presence` не согласованы между инстансами; кеш `webinarByRoom` навсегда запоминает «не вебинар».
11. Посещаемость: нет UNIQUE, гонки дубликатов и лимита, повторный вход после `leave` засчитывает до 120 с.
12. `GET /v1/webinars/:id/messages` отдаёт самые старые 300 сообщений.
13. Расхождения лимитов: запись вебинара 4 GiB (код) против 2g (nginx); `/v1/` без `proxy_read_timeout` (генерация субтитров, 60 с по умолчанию).
14. `videoError` используется и как поле ошибки, и как информационная заметка успешной обработки; статус `UPLOADED` не используется; назначение `nonce` в `/v1/media/capabilities` не ясно.
