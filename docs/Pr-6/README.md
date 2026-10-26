# Пр-6: проектная документация SkillUp (4 диаграммы)

Файлы: `ФИО_Задание_6.drawio` (4 страницы: прецеденты, классы, деятельность, ER), `1_use_case.png`…`4_er.png`, `ФИО_Задание_6.pdf`. Переименуйте файлы под свои ФИО. Открыть .drawio можно в draw.io (app.diagrams.net) и Visio (импорт).

## Соответствие заданию

| Диаграмма | Требование | Выполнено |
|---|---|---|
| Прецеденты | ≥4 актёров, 1 внешняя система | 5: Посетитель, Студент, Преподаватель, Администратор, Jitsi Meet (внешняя) |
| | ≥10 прецедентов | 21 |
| | 3 include, 2 extend, связь с внешним актором | 4 include, 3 extend; Jitsi связан с «Участвовать в вебинаре» и «Провести вебинар» |
| | граница системы | да |
| Классы | ≥8 классов, интерфейс, enum | 17 классов, интерфейс Gradable, 2 перечисления (Role, QuestionType) |
| | атрибуты с типами, методы, видимость | да (+ публичные, − закрытые) |
| | наследование, агрегация, композиция, зависимость, ассоциации с ролями и кратностями | да: Student/Teacher/Admin → User; Lesson ◇ Quiz; Course ◆ Module и др.; «use», «create»; роли и кратности на концах |
| Деятельность | сквозной процесс | подготовка курса → запись студента → обучение → сертификат → отзыв |
| | ≥3 решения, 1 параллельный блок, 1 слияние, начальный и конечный узлы | 4 решения, fork/join (4 ветки), 3 узла слияния, начальный и 2 конечных узла |
| | ≥4 дорожки | 4: Студент, Платформа SkillUp, Преподаватель, Администратор |
| ER (Crow's Foot) | ≥6 сущностей, ≥1 справочник | 11 сущностей, 2 справочника (ROLE, QUESTION_TYPE) |
| | PK, FK, обязательность, кардинальность | да (PK, FK, UK; значки «ровно один», «ноль или много», «один или много») |
| | связь M:N через связующую сущность | USER — ENROLLMENT — COURSE |
| Оформление | единая цветовая легенда, по странице на тип | да; легенда на каждой странице |

## Допущения и отличия от реального проекта

- Диаграммы — концептуальные, по реальной системе, но упрощённые: на ER не показаны таблицы reviews, assignment_submissions, webinars, форум и др.
- Справочники ROLE и QUESTION_TYPE в реальной базе — не таблицы, а столбцы с CHECK-ограничением (`users.role`, `questions.type`); на ER они показаны таблицами, а в классах — перечислениями Role и QuestionType.
- Классы Student, Teacher, Admin — концептуальные: в базе один `users` со столбцом role.
- Преподаватель и администратор входят в систему так же, как студент: отдельная линия к «Войти» на диаграмме прецедентов не проведена.
- Файлы сгенерированы скриптом (не нарисованы вручную в draw.io); открываются и редактируются в draw.io как обычно, но автоматическая раскладка стрелок при правке может измениться.
- Как PNG/PDF выглядят в draw.io desktop, не проверялось: картинки отрендерены просмотрщиком draw.io в браузере.

## Проверка согласованности

См. последнюю страницу PDF. Кратко:

| № | Прецедент | Метод класса | Действие Activity | ER |
|---|---|---|---|---|
| 1 | Зарегистрироваться | User.register() | «Зарегистрироваться или войти» | USER |
| 2 | Просмотреть каталог курсов | Course.search() | «Просмотреть каталог курсов» | COURSE |
| 3 | Войти | User.login() | «Зарегистрироваться или войти» | USER |
| 4 | Подтвердить код 2FA (extend) | User.verify2fa() | «Подтвердить код 2FA» | USER.is_2fa_enabled |
| 5 | Записаться на курс (include Войти) | Student.enroll() → Enrollment | «Выбрать курс и записаться», «Создать запись на курс…» | ENROLLMENT (связующая M:N) |
| 6 | Смотреть урок | Student.completeLesson(), Lesson.markCompleted() | «Смотреть уроки, отмечать пройденными» | LESSON, ENROLLMENT.progress |
| 7 | Оставить отзыв о курсе (extend) | Student.leaveReview() → Review | «Оставить отзыв о курсе» | таблица reviews есть в БД, на ER не показана |
| 8 | Пройти тест | Student.submitQuiz() → QuizSubmission | «Пройти тест» | QUIZ, QUIZ_SUBMISSION |
| 9 | Проверить ответы автоматически (include) | QuizEngine.evaluate() | «Проверить ответы автоматически», «Тест сдан?» | QUESTION, QUESTION_TYPE |
| 10 | Сдать задание | Student.submitAssignment() → AssignmentSubmission | «Сдать задание» | таблица assignment_submissions есть в БД, на ER не показана |
| 11 | Проверить задание и оценить | Teacher.grade(Gradable) | «Проверить задание и оценить» | — |
| 12 | Получить сертификат | Student.requestCertificate() → Certificate | «Прогресс 100%?», «Скачать сертификат» | CERTIFICATE |
| 13 | Сформировать PDF с QR-кодом (include) | Certificate.generatePdf() | «Сформировать PDF-сертификат с QR-кодом» | CERTIFICATE.issued_at |
| 14 | Участвовать в вебинаре (внешний актор Jitsi) | Webinar.join() | «Участвовать в вебинаре (Jitsi)» | таблица webinars есть в БД, на ER не показана |
| 15 | Провести вебинар (внешний актор Jitsi) | Teacher.startWebinar() | «Провести вебинар (Jitsi)» | — |
| 16 | Создать курс и уроки | Teacher.createCourse(), Course.addModule(), Module.addLesson() | «Создать курс и уроки» | COURSE, MODULE, LESSON |
| 17 | Загрузить видео | Teacher.uploadVideo() | «Загрузить видео: HLS-шифрование и субтитры» | LESSON.video_status |
| 18 | Преобразовать в HLS с шифрованием (include) | Lesson.convertToHls() | «Загрузить видео: HLS-шифрование и субтитры» | LESSON.video_status |
| 19 | Создать субтитры (extend) | Lesson.generateSubtitles() | «Загрузить видео: HLS-шифрование и субтитры» | LESSON (субтитры) |
| 20 | Назначить роль пользователю | Admin.changeRole(user, Role) | «Назначить роль «Преподаватель»» | USER.role_code → ROLE |
| 21 | Модерировать отзывы | Admin.moderateReview() | «Проверить отзыв», «Опубликовать на сайте», «Скрыть отзыв» | таблица reviews есть в БД, на ER не показана |

| Сущность ER | Класс или атрибут |
|---|---|
| ROLE (справочник) | «enumeration» Role |
| QUESTION_TYPE (справочник) | «enumeration» QuestionType |
| USER | User (наследники Student, Teacher, Admin) |
| ENROLLMENT | Enrollment |
| COURSE | Course |
| MODULE | Module |
| LESSON | Lesson (атрибут videoStatus — LESSON.video_status) |
| QUIZ | Quiz |
| QUESTION | Question (атрибут type — QUESTION.type_code) |
| QUIZ_SUBMISSION | QuizSubmission |
| CERTIFICATE | Certificate |
