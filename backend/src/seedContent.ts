/**
 * Наполнение платформы демо-контентом по макету SkillUp: курсы, уроки, тесты,
 * задания, вебинары, форум, материалы, студенты с прогрессом и рейтингом.
 *
 * Запуск (из папки backend): `npm run seed:content`. Скрипт идемпотентен: всё,
 * что уже есть (по email / названию / комнате), повторно не создаётся.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { prisma } from "./prisma";

type Q = { t: "c" | "x" | "m" | "o"; q: string; o?: string[]; a?: string | string[]; m?: string[][] };
type Lesson = { title: string; dur: string; text: string; points: string; task: string };
type CourseDef = {
  key: string;
  title: string;
  description: string;
  teacher: string;
  track: number;
  modules: { title: string; lessons: Lesson[] }[];
};

// ------------------------------------------------------------------ люди
const TEACHERS = [
  { email: "teacher@skillup.ru", name: "Иван Преподаватель" }, // «И. Власов» в макете
  { email: "elena@skillup.ru", name: "Елена Миронова" },
  { email: "dmitry@skillup.ru", name: "Дмитрий Карпов" },
  { email: "alexander@skillup.ru", name: "Александр Громов" },
];

const STUDENTS = [
  { email: "student@skillup.ru", name: "Мария Студентова", base: 80, streak: 2, lab: ["pz"] },
  { email: "anna@skillup.ru", name: "Анна Орлова", base: 85, streak: 5, lab: ["pz", "bg"] },
  { email: "denis@skillup.ru", name: "Денис Кротов", base: 58, streak: 1, lab: [] },
  { email: "lena@skillup.ru", name: "Лена Ким", base: 76, streak: 3, lab: ["pz", "mm"] },
  { email: "artem@skillup.ru", name: "Артём Беляев", base: 40, streak: 0, lab: [] },
  { email: "sofia@skillup.ru", name: "София Новак", base: 92, streak: 8, lab: ["pz", "bg", "ct", "mm"] },
  { email: "alina@skillup.ru", name: "Алина Тарасова", base: 70, streak: 4, lab: ["ct"] },
  { email: "maxim@skillup.ru", name: "Максим Рябов", base: 64, streak: 2, lab: ["bg"] },
];

// Прогресс: сколько уроков курса пройдено у студента (по порядку).
const PROGRESS: Record<string, Record<string, number>> = {
  "student@skillup.ru": { py: 3, ux: 2, js: 1, web: 3 },
  "anna@skillup.ru": { py: 3, ux: 2, js: 1, web: 3 },
  "denis@skillup.ru": { py: 2, js: 1, sql: 1 },
  "lena@skillup.ru": { py: 4, web: 2, git: 2, sql: 2 },
  "artem@skillup.ru": { py: 1, ux: 1 },
  "sofia@skillup.ru": { py: 4, js: 3, ux: 3, web: 3, sql: 4, git: 3 },
  "alina@skillup.ru": { ux: 3, fg: 2, web: 2 },
  "maxim@skillup.ru": { sql: 3, git: 1, js: 2 },
};

// ------------------------------------------------------------------ курсы
const L = (title: string, dur: string, text: string, points: string, task: string): Lesson => ({ title, dur, text, points, task });

const COURSES: CourseDef[] = [
  {
    key: "py", title: "Python для начинающих", teacher: "teacher@skillup.ru", track: 0,
    description: "Первый язык программирования: переменные, условия, циклы, функции и работа с файлами на практических заданиях.",
    modules: [
      { title: "Модуль 1. Основы языка", lessons: [
        L("Переменные и типы", "24:10", "В Python переменная создаётся присваиванием, тип определяется значением. Основные типы: int, float, str, bool.", "Имя переменной описывает смысл|Функция type() показывает тип значения|Строки удобно форматировать f-строками", "Напишите программу, которая хранит имя и возраст и выводит приветствие f-строкой."),
        L("Условия и циклы", "31:45", "Условия if, elif и else выбирают ветку выполнения, циклы for и while повторяют действия.", "Отступ входит в синтаксис|range(n) даёт числа от 0 до n-1|break и continue управляют циклом", "Выведите таблицу умножения на 7 с помощью цикла for."),
      ] },
      { title: "Модуль 2. Функции и файлы", lessons: [
        L("Функции", "28:20", "Функция объединяет действия под одним именем, принимает параметры и возвращает результат через return.", "def задаёт функцию|Параметры могут иметь значения по умолчанию|Без return функция возвращает None", "Напишите функцию area(w, h), которая возвращает площадь прямоугольника."),
        L("Работа с файлами", "35:02", "Файлы читают и пишут через open() и менеджер контекста with, который сам закрывает файл.", "Режимы r, w и a: чтение, запись, добавление|Читайте файл построчно циклом for|Указывайте encoding=\"utf-8\"", "Прочитайте текстовый файл и посчитайте число строк и слов."),
      ] },
    ],
  },
  {
    key: "ux", title: "UI/UX-дизайн: основы", teacher: "elena@skillup.ru", track: 1,
    description: "Композиция, цвет, типографика и первые прототипы: как сделать интерфейс понятным и красивым.",
    modules: [
      { title: "Модуль 1. Визуальный язык", lessons: [
        L("Принципы композиции", "19:30", "Композиция управляет вниманием: размер, контраст и расположение элементов задают порядок чтения.", "Сетка даёт ритм и выравнивание|Свободное пространство группирует элементы|Один главный акцент на экран", "Перерисуйте экран приложения так, чтобы главная кнопка была заметна за секунду."),
        L("Цвет и типографика", "26:15", "Цвет и типографика создают иерархию и настроение. Для текста важны контраст и читаемый размер.", "Контраст текста не ниже 4,5:1|Не более двух гарнитур|Цвет не должен быть единственным носителем смысла", "Подберите палитру из основного, нейтрального и семантических цветов."),
      ] },
      { title: "Модуль 2. Прототипирование", lessons: [
        L("Прототипы в Figma", "41:00", "Прототип показывает поведение интерфейса до разработки. Связи между кадрами задают переходы.", "Начинайте с простого сценария|Проверяйте путь пользователя от начала до цели|Тестируйте на пяти людях", "Соберите кликабельный прототип онбординга из трёх экранов."),
      ] },
    ],
  },
  {
    key: "js", title: "JavaScript и React", teacher: "dmitry@skillup.ru", track: 0,
    description: "Современный JavaScript и React: компоненты, props, состояние и хуки на практике.",
    modules: [
      { title: "Модуль 1. JavaScript", lessons: [
        L("Основы JS", "33:20", "JavaScript работает в браузере и на сервере. let и const объявляют переменные, функции являются значениями.", "Используйте const по умолчанию|=== сравнивает без приведения типов|map, filter и reduce заменяют многие циклы", "Напишите функцию, которая возвращает квадраты чётных чисел из массива."),
      ] },
      { title: "Модуль 2. React", lessons: [
        L("Компоненты", "29:40", "Компонент React — функция, возвращающая JSX. Данные передаются сверху вниз через props.", "Название компонента с заглавной буквы|Props только для чтения|Список требует уникального key", "Сделайте компонент Card с заголовком и текстом из props."),
        L("Хуки", "37:05", "Хуки добавляют функциям состояние и эффекты. useState хранит значение, useEffect выполняет побочные действия.", "Хуки вызывают на верхнем уровне компонента|Массив зависимостей управляет запуском эффекта|Подписки очищают в return эффекта", "Сделайте счётчик с кнопками плюс и минус на useState."),
      ] },
    ],
  },
  {
    key: "web", title: "HTML и CSS с нуля", teacher: "dmitry@skillup.ru", track: 0,
    description: "Вёрстка страниц с нуля: семантическая разметка, Flexbox, Grid и адаптивность под любые экраны.",
    modules: [
      { title: "Модуль 1. Разметка", lessons: [
        L("Разметка страницы", "22:00", "HTML описывает смысл страницы. Теги header, main, section и footer помогают людям и поисковикам.", "Один h1 на страницу|У изображений есть alt|Подпись label связана с полем формы", "Разметьте страницу-визитку с шапкой, секциями и подвалом."),
      ] },
      { title: "Модуль 2. Стили и адаптивность", lessons: [
        L("Стили и сетка", "27:30", "CSS отвечает за вид. Flexbox удобен для одномерных рядов, Grid для двумерных сеток.", "Размеры текста лучше задавать в rem|gap заменяет внешние отступы между элементами|Специфичность решает конфликты стилей", "Сверстайте галерею карточек на Grid в три колонки."),
        L("Адаптивная вёрстка", "30:10", "Адаптивная вёрстка подстраивает страницу под экран. Начинайте с мобильной версии и добавляйте медиа-запросы.", "Метатег viewport обязателен|Изображениям задают max-width: 100%|Проверяйте три ширины экрана", "Сделайте сетку карточек, которая на телефоне превращается в одну колонку."),
      ] },
    ],
  },
  {
    key: "sql", title: "SQL и базы данных", teacher: "alexander@skillup.ru", track: 0,
    description: "Реляционные базы данных и язык SQL: выборки, фильтры, соединения таблиц, группировка и агрегаты.",
    modules: [
      { title: "Модуль 1. Первые запросы", lessons: [
        L("Таблицы и SELECT", "21:40", "База данных хранит данные в таблицах. SELECT выбирает столбцы, FROM указывает таблицу.", "Лучше перечислять нужные столбцы, чем брать все|LIMIT ограничивает число строк|Регистр ключевых слов не важен", "Выберите имена и города всех клиентов из таблицы customers."),
        L("Фильтры и сортировка", "26:05", "WHERE фильтрует строки, ORDER BY сортирует результат, AND и OR объединяют условия.", "Текстовые значения пишут в кавычках|LIKE ищет по шаблону|DESC сортирует по убыванию", "Найдите заказы дороже 1000 рублей за последний месяц и отсортируйте по сумме."),
      ] },
      { title: "Модуль 2. Связи и агрегаты", lessons: [
        L("JOIN: связи таблиц", "34:20", "JOIN объединяет таблицы по ключу. INNER JOIN оставляет совпадения, LEFT JOIN сохраняет все строки левой таблицы.", "Связь обычно идёт по id|Давайте таблицам короткие псевдонимы|Условие ON обязательно", "Выведите клиентов с суммой их заказов, включая клиентов без заказов."),
        L("Группировка и агрегаты", "31:15", "GROUP BY собирает строки в группы, а COUNT, SUM и AVG считают итоги. HAVING фильтрует готовые группы.", "WHERE работает до группировки, HAVING после|Столбец без агрегата должен быть в GROUP BY|COUNT(*) считает строки", "Посчитайте выручку по месяцам и выберите месяцы выше среднего."),
      ] },
    ],
  },
  {
    key: "git", title: "Git и командная работа", teacher: "dmitry@skillup.ru", track: 0,
    description: "Контроль версий и командный процесс: коммиты, ветки, слияния, pull request и ревью кода.",
    modules: [
      { title: "Модуль 1. Основы", lessons: [
        L("Первый репозиторий", "18:50", "Git хранит историю изменений проекта. Репозиторий создаёт git init, снимки состояния фиксируют коммиты.", "git status показывает изменения|git add готовит файлы к коммиту|Сообщение коммита описывает, что сделано", "Создайте репозиторий, добавьте README и сделайте три осмысленных коммита."),
      ] },
      { title: "Модуль 2. Командная работа", lessons: [
        L("Ветки и слияние", "27:30", "Ветки позволяют работать над задачей изолированно. Готовую ветку сливают в основную командой merge.", "Одна задача — одна ветка|Конфликты решают вручную и коммитят|Перед слиянием обновите ветку из main", "Создайте ветку feature, внесите изменения и слейте её в main."),
        L("Pull request и ревью", "29:10", "Pull request — запрос на слияние ветки с обсуждением. Ревью помогает находить ошибки и делиться знаниями.", "Описывайте, что и зачем изменили|Делайте небольшие PR|Отвечайте на комментарии вежливо", "Откройте PR со своими изменениями и оставьте ревью на чужой."),
      ] },
    ],
  },
  {
    key: "fg", title: "Figma: прототипы и анимации", teacher: "elena@skillup.ru", track: 1,
    description: "Auto layout, компоненты с вариантами и интерактивные прототипы со Smart animate.",
    modules: [
      { title: "Модуль 1. Системный подход", lessons: [
        L("Auto layout", "23:25", "Auto layout автоматически расставляет элементы и меняет размер блока под содержимое.", "Направление и отступы задают поведение|Hug и Fill определяют размер|Вложенный auto layout строит сложные интерфейсы", "Соберите карточку товара на auto layout, чтобы она растягивалась по ширине."),
        L("Компоненты и варианты", "28:40", "Компоненты повторно используют элементы, а варианты собирают состояния в одном наборе.", "Изменение мастера обновляет все копии|Свойства варианта: состояние и размер|Называйте варианты предсказуемо", "Создайте кнопку с вариантами default, hover и disabled."),
      ] },
      { title: "Модуль 2. Анимации", lessons: [
        L("Интерактивные прототипы", "36:00", "Smart animate плавно переводит элементы между кадрами с одинаковыми слоями. Это основа микроанимаций.", "Называйте слои одинаково на обоих кадрах|Длительность 200–400 мс|Анимация должна объяснять, а не отвлекать", "Сделайте переключатель, который плавно двигает бегунок."),
      ] },
    ],
  },
];

const BASE_COURSE = "Основы веб-разработки"; // курс из первичного сида

// ------------------------------------------------------------------ тесты
// course — ключ курса, lesson — индекс урока (по порядку), к которому привязан тест.
const TESTS: { course: string; lesson: number; title: string; q: Q[] }[] = [
  { course: "py", lesson: 0, title: "Python: основы", q: [
    { t: "c", q: "Какой тип у значения 3.14?", o: ["int", "float", "str", "bool"], a: "float" },
    { t: "c", q: "Верно ли, что tuple нельзя изменить после создания?", o: ["Верно", "Неверно"], a: "Верно" },
    { t: "m", q: "Сопоставьте структуру и пример", m: [["list", "[1, 2, 3]"], ["dict", "{'a': 1}"], ["tuple", "(1, 2, 3)"]] },
    { t: "o", q: "Какое ключевое слово объявляет функцию?", a: ["def"] },
    { t: "o", q: "Какой оператор делит нацело?", a: ["//"] },
  ] },
  { course: "py", lesson: 1, title: "Python: циклы и функции", q: [
    { t: "c", q: "Сколько раз выполнится цикл for i in range(3)?", o: ["2", "3", "4"], a: "3" },
    { t: "c", q: "Что вернёт len([1, 2, 3, 4])?", o: ["3", "4", "5"], a: "4" },
    { t: "x", q: "Какие значения считаются ложными в условии?", o: ["0", '""', "[]", '"0"'], a: ["0", '""', "[]"] },
    { t: "o", q: "Какое слово досрочно прерывает цикл?", a: ["break"] },
    { t: "o", q: "Какое слово пропускает текущую итерацию?", a: ["continue"] },
    { t: "m", q: "Сопоставьте метод списка и действие", m: [["append", "добавить в конец"], ["pop", "убрать и вернуть последний"], ["sort", "упорядочить список"]] },
  ] },
  { course: "js", lesson: 0, title: "JavaScript: основы", q: [
    { t: "c", q: "Какое ключевое слово объявляет константу?", o: ["var", "let", "const"], a: "const" },
    { t: "c", q: "Что вернёт typeof null?", o: ["null", "object", "undefined"], a: "object" },
    { t: "x", q: "Какие методы массива возвращают новый массив?", o: ["map", "filter", "forEach", "slice"], a: ["map", "filter", "slice"] },
    { t: "o", q: "Какой оператор проверяет равенство без приведения типов? Введите символы.", a: ["==="] },
    { t: "m", q: "Сопоставьте метод и назначение", m: [["map", "преобразовать элементы"], ["filter", "отобрать элементы"], ["reduce", "свернуть в одно значение"]] },
    { t: "c", q: "Что такое замыкание?", o: ["Функция, которая помнит переменные места создания", "Способ закрыть окно браузера", "Цикл без условия"], a: "Функция, которая помнит переменные места создания" },
  ] },
  { course: "js", lesson: 1, title: "React: компоненты и хуки", q: [
    { t: "c", q: "Какой хук хранит состояние компонента?", o: ["useEffect", "useState", "useRef"], a: "useState" },
    { t: "c", q: "Когда выполняется useEffect с пустым массивом зависимостей?", o: ["При каждом рендере", "Один раз после первого рендера", "Никогда"], a: "Один раз после первого рендера" },
    { t: "x", q: "Какие утверждения о props верны?", o: ["Передаются от родителя к потомку", "Компонент может менять props напрямую", "Похожи на аргументы функции"], a: ["Передаются от родителя к потомку", "Похожи на аргументы функции"] },
    { t: "o", q: "Как называется специальный атрибут для уникальности элементов списка?", a: ["key"] },
    { t: "m", q: "Сопоставьте хук и назначение", m: [["useState", "состояние"], ["useEffect", "побочные эффекты"], ["useRef", "ссылка на DOM-элемент"]] },
  ] },
  { course: "ux", lesson: 1, title: "UI/UX: композиция и цвет", q: [
    { t: "c", q: "Какой минимальный контраст обычного текста по WCAG AA?", o: ["3:1", "4.5:1", "7:1"], a: "4.5:1" },
    { t: "c", q: "Какой приём делит макет сеткой 3 на 3 и ставит акценты на пересечениях?", o: ["Правило третей", "Правило пяти секунд", "Золотая рыбка"], a: "Правило третей" },
    { t: "x", q: "Что относится к принципам гештальта?", o: ["Близость", "Сходство", "Скорость загрузки", "Замкнутость"], a: ["Близость", "Сходство", "Замкнутость"] },
    { t: "o", q: "Как называется расстояние между строками текста?", a: ["интерлиньяж", "межстрочный интервал", "межстрочный", "лидинг"] },
    { t: "m", q: "Сопоставьте роль цвета и применение", m: [["Основной", "главные кнопки и акценты"], ["Нейтральный", "фон и текст"], ["Семантический", "успех, ошибка, предупреждение"]] },
    { t: "c", q: "Сколько шрифтовых гарнитур разумно использовать в одном макете?", o: ["1–2", "5–6", "Чем больше, тем лучше"], a: "1–2" },
  ] },
  { course: "fg", lesson: 1, title: "Figma: прототипы и анимации", q: [
    { t: "c", q: "Как называется функция автоматической подстройки блока под содержимое?", o: ["Auto layout", "Boolean group", "Frame lock"], a: "Auto layout" },
    { t: "c", q: "Что произойдёт при изменении мастер-компонента?", o: ["Обновятся все его копии", "Удалится страница", "Файл экспортируется в PDF"], a: "Обновятся все его копии" },
    { t: "x", q: "Какие переходы доступны в прототипе Figma?", o: ["Smart animate", "Dissolve", "Slide in", "Compile"], a: ["Smart animate", "Dissolve", "Slide in"] },
    { t: "o", q: "Как называется набор состояний одного компонента (обычная, наведение, нажата)?", a: ["variants", "варианты", "вариант"] },
    { t: "m", q: "Сопоставьте объект и назначение", m: [["Frame", "контейнер с границами экрана"], ["Component", "повторно используемый элемент"], ["Style", "общие цвета и шрифты"]] },
  ] },
  { course: "web", lesson: 1, title: "HTML и CSS", q: [
    { t: "c", q: "Какой тег задаёт основной заголовок страницы?", o: ["<h1>", "<head>", "<title>"], a: "<h1>" },
    { t: "c", q: "Какая запись включает flex-контейнер?", o: ["display: flex", "flex: container", "position: flex"], a: "display: flex" },
    { t: "x", q: "Какие единицы относительные?", o: ["px", "rem", "%", "vw"], a: ["rem", "%", "vw"] },
    { t: "o", q: "Какой атрибут тега img задаёт альтернативный текст?", a: ["alt"] },
    { t: "m", q: "Сопоставьте свойство и действие", m: [["margin", "внешний отступ"], ["padding", "внутренний отступ"], ["border", "рамка"]] },
    { t: "c", q: "Какой медиа-запрос применяется к экранам не шире 600 пикселей?", o: ["@media (max-width: 600px)", "@media (min-width: 600px)", "@media screen only"], a: "@media (max-width: 600px)" },
  ] },
  { course: "sql", lesson: 1, title: "SQL: запросы", q: [
    { t: "c", q: "Какая команда выбирает данные из таблицы?", o: ["SELECT", "INSERT", "DELETE"], a: "SELECT" },
    { t: "c", q: "Чем LEFT JOIN отличается от INNER JOIN?", o: ["LEFT JOIN сохраняет все строки левой таблицы", "INNER JOIN всегда быстрее", "Ничем"], a: "LEFT JOIN сохраняет все строки левой таблицы" },
    { t: "x", q: "Какие функции агрегирующие?", o: ["COUNT", "SUM", "LOWER", "AVG"], a: ["COUNT", "SUM", "AVG"] },
    { t: "o", q: "Какое слово фильтрует уже сгруппированные данные?", a: ["having"] },
    { t: "m", q: "Сопоставьте оператор и назначение", m: [["WHERE", "фильтр строк до группировки"], ["GROUP BY", "объединение строк в группы"], ["ORDER BY", "сортировка результата"]] },
  ] },
  { course: "git", lesson: 1, title: "Git и командная работа", q: [
    { t: "c", q: "Какая команда создаёт коммит?", o: ["git commit", "git push", "git clone"], a: "git commit" },
    { t: "c", q: "Что делает git pull?", o: ["Получает и объединяет изменения из удалённого репозитория", "Удаляет ветку", "Создаёт тег"], a: "Получает и объединяет изменения из удалённого репозитория" },
    { t: "x", q: "Что относится к хорошим практикам коммитов?", o: ["Короткие понятные сообщения", "Один коммит на всю неделю", "Небольшие логические изменения", "Коммитить пароли"], a: ["Короткие понятные сообщения", "Небольшие логические изменения"] },
    { t: "o", q: "Как сокращённо называется запрос на слияние ветки в GitHub?", a: ["pr", "pull request"] },
    { t: "m", q: "Сопоставьте команду и действие", m: [["branch", "ветка разработки"], ["merge", "слияние веток"], ["rebase", "перенос коммитов на новую базу"]] },
  ] },
];

// ------------------------------------------------------------------ вебинары
// o — смещение в днях от сегодня (отрицательное — архив), t — время начала.
const WEBINARS: { id: string; course: string; teacher: string; o: number; t: string; n: string; min: number }[] = [
  { id: "u1", course: "py", teacher: "teacher@skillup.ru", o: 0, t: "19:00", n: "Разбор домашних заданий по Python", min: 60 },
  { id: "u2", course: "js", teacher: "dmitry@skillup.ru", o: 2, t: "18:30", n: "React: хуки на практике", min: 75 },
  { id: "u3", course: "fg", teacher: "elena@skillup.ru", o: 4, t: "19:00", n: "Figma: микроанимации со Smart animate", min: 60 },
  { id: "u4", course: "sql", teacher: "alexander@skillup.ru", o: 7, t: "18:00", n: "SQL: JOIN без боли", min: 60 },
  { id: "u5", course: "git", teacher: "dmitry@skillup.ru", o: 9, t: "19:30", n: "Git: командный процесс и ревью", min: 60 },
  { id: "u6", course: BASE_COURSE, teacher: "teacher@skillup.ru", o: 13, t: "12:00", n: "Встреча с выпускниками: первая работа в IT", min: 90 },
  { id: "a1", course: "py", teacher: "teacher@skillup.ru", o: -2, t: "19:00", n: "Python: функции и области видимости", min: 58 },
  { id: "a2", course: "ux", teacher: "elena@skillup.ru", o: -4, t: "18:30", n: "Композиция интерфейса: с чего начать", min: 64 },
  { id: "a3", course: "js", teacher: "dmitry@skillup.ru", o: -6, t: "19:00", n: "Введение в React: компоненты", min: 72 },
  { id: "a4", course: "web", teacher: "dmitry@skillup.ru", o: -9, t: "18:00", n: "Адаптивная вёрстка за 60 минут", min: 61 },
  { id: "a5", course: "ux", teacher: "elena@skillup.ru", o: -12, t: "19:00", n: "Цвет и контраст: доступный дизайн", min: 55 },
  { id: "a6", course: "git", teacher: "dmitry@skillup.ru", o: -15, t: "18:30", n: "Git для начинающих", min: 58 },
  { id: "a7", course: "sql", teacher: "alexander@skillup.ru", o: -18, t: "19:00", n: "Основы SQL: первые запросы", min: 62 },
  { id: "a8", course: BASE_COURSE, teacher: "teacher@skillup.ru", o: -21, t: "12:00", n: "Как собрать портфолио новичку", min: 80 },
];

// ------------------------------------------------------------------ форум
const FORUM: { course: string; author: string; title: string; ok: boolean; replies: [string, string][] }[] = [
  { course: "py", author: "lena@skillup.ru", title: "IndentationError: unexpected indent, что это?", ok: true, replies: [["teacher@skillup.ru", "В Python отступ входит в синтаксис. Проверьте, что в блоке только пробелы или только табы, лучше четыре пробела."]] },
  { course: "js", author: "denis@skillup.ru", title: "useEffect запускается бесконечно, помогите", ok: true, replies: [["dmitry@skillup.ru", "Скорее всего, в зависимостях объект, который создаётся заново на каждом рендере. Вынесите его за компонент или оберните в useMemo."]] },
  { course: "web", author: "alina@skillup.ru", title: "Grid или Flexbox для карточек товаров?", ok: false, replies: [["dmitry@skillup.ru", "Для сетки карточек удобнее Grid: колонки задаются одной строкой, а gap даёт ровные отступы. Flexbox лучше для одной строки или колонки."], ["sofia@skillup.ru", "Можно взять repeat(auto-fill, minmax(240px, 1fr)): колонки подстроятся под ширину сами."]] },
  { course: "ux", author: "artem@skillup.ru", title: "Как выбрать цвета для проекта, если нет бренда?", ok: false, replies: [["elena@skillup.ru", "Начните с одного основного цвета и нейтральной шкалы серых, затем добавьте семантические цвета. Проверьте контраст в практике «Контраст»."]] },
  { course: "sql", author: "maxim@skillup.ru", title: "Чем отличается INNER JOIN от LEFT JOIN?", ok: true, replies: [["alexander@skillup.ru", "INNER JOIN оставляет только совпадения. LEFT JOIN сохраняет все строки левой таблицы, а пустые значения справа заполняет NULL."]] },
  { course: "git", author: "sofia@skillup.ru", title: "Merge или rebase: что использовать в команде?", ok: false, replies: [["dmitry@skillup.ru", "Договоритесь внутри команды. Merge безопаснее и сохраняет историю, rebase делает её линейной, но его нельзя применять к общим веткам."]] },
  { course: BASE_COURSE, author: "lena@skillup.ru", title: "С чего начать портфолио новичку?", ok: false, replies: [["elena@skillup.ru", "Три небольших проекта лучше десяти сырых. Для каждого опишите задачу, ваше решение и результат."], ["teacher@skillup.ru", "И добавьте ссылки на репозиторий и живую версию, это сильно помогает на собеседовании."]] },
  { course: BASE_COURSE, author: "denis@skillup.ru", title: "Как подготовиться к хакатону за неделю?", ok: false, replies: [["alina@skillup.ru", "Соберите команду заранее, выберите стек, который знаете, и потренируйтесь собирать прототип за четыре часа. Лайвкодинг в субботу как раз для этого."]] },
];

// ------------------------------------------------------------------ материалы
const LIB: { id: string; title: string; course: string; lesson: number; text: string }[] = [
  { id: "py", title: "Шпаргалка: Python на одной странице", course: "py", lesson: 0, text: `ПЕРЕМЕННЫЕ И ТИПЫ
x = 5 (int), y = 3.14 (float), s = "текст" (str), ok = True (bool)
f"Привет, {name}" - f-строка

СПИСКИ И СЛОВАРИ
a = [1, 2, 3]; a.append(4); a[0]; len(a)
d = {"ключ": 1}; d["ключ"]; d.get("нет", 0)

УСЛОВИЯ И ЦИКЛЫ
if x > 0: ... elif x == 0: ... else: ...
for i in range(5): ...
while условие: ...   (break, continue)

ФУНКЦИИ
def area(w, h=1):
    return w * h

ФАЙЛЫ
with open("a.txt", encoding="utf-8") as f:
    for line in f: ...` },
  { id: "git", title: "Шпаргалка по Git", course: "git", lesson: 0, text: `НАЧАЛО: git init | git clone <url>
СНИМОК: git status | git add . | git commit -m "Что сделано"
ИСТОРИЯ: git log --oneline | git diff
ВЕТКИ: git branch | git switch -c feature | git merge feature
УДАЛЁННЫЙ РЕПОЗИТОРИЙ: git pull | git push -u origin feature
ОТКАТ: git restore файл | git revert <коммит>

ЗОЛОТЫЕ ПРАВИЛА
- Один коммит содержит одну мысль
- Перед работой делайте git pull
- Не добавляйте в репозиторий пароли и ключи` },
  { id: "sql", title: "Шпаргалка по SQL", course: "sql", lesson: 0, text: `ВЫБОРКА
SELECT имя, город FROM clients WHERE город = 'Москва' ORDER BY имя LIMIT 10;

СОЕДИНЕНИЕ
SELECT c.имя, o.сумма FROM clients c LEFT JOIN orders o ON o.client_id = c.id;

АГРЕГАТЫ: COUNT(*), SUM(сумма), AVG(сумма), MIN, MAX

ГРУППИРОВКА
SELECT город, COUNT(*) FROM clients GROUP BY город HAVING COUNT(*) > 5;

ИЗМЕНЕНИЯ
INSERT INTO t (a, b) VALUES (1, 2);
UPDATE t SET a = 3 WHERE id = 1;
DELETE FROM t WHERE id = 1;

Перед UPDATE и DELETE всегда проверяйте WHERE.` },
  { id: "css", title: "Flexbox и Grid: быстрый справочник", course: "web", lesson: 1, text: `FLEXBOX (одна ось)
display: flex; flex-direction: row | column;
justify-content: space-between; align-items: center;
gap: 12px; flex: 1 1 200px;

GRID (две оси)
display: grid;
grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
gap: 16px;

АДАПТИВНОСТЬ
<meta name="viewport" content="width=device-width, initial-scale=1">
@media (max-width: 600px) { ... }

ЕДИНИЦЫ
rem для текста, % и fr для сеток, vw и vh для блоков на весь экран.` },
  { id: "fig", title: "Горячие клавиши Figma", course: "fg", lesson: 0, text: `V - выбор | R - прямоугольник | T - текст | F - фрейм | P - перо
Ctrl/Cmd + D - дублировать | Ctrl/Cmd + G - сгруппировать
Shift + A - Auto layout | Ctrl/Cmd + Alt + K - создать компонент
Ctrl/Cmd + Alt + C / V - копировать / вставить стиль
Пробел + перетаскивание - двигать холст
Ctrl/Cmd + колесо - масштаб
Shift + 1 - вписать всё | Shift + 2 - вписать выделение` },
  { id: "a11y", title: "Чек-лист доступного интерфейса", course: "ux", lesson: 1, text: `[ ] Контраст текста не ниже 4,5:1
[ ] Размер текста от 16 px
[ ] Цвет не единственный носитель смысла
[ ] У каждого изображения есть описание (alt)
[ ] Кликабельные области не меньше 44 на 44 px
[ ] Виден фокус при навигации с клавиатуры
[ ] У полей формы есть подписи и понятные сообщения об ошибках
[ ] Анимации можно отключить и они не мигают чаще трёх раз в секунду` },
  { id: "cv", title: "Шаблон резюме джуниора", course: BASE_COURSE, lesson: 0, text: `ИМЯ ФАМИЛИЯ - Junior Frontend-разработчик
Контакты: почта, Telegram, GitHub, портфолио

О СЕБЕ (2-3 строки)
Чем занимаетесь и какую работу ищете.

НАВЫКИ
HTML, CSS, JavaScript, React, Git

ПРОЕКТЫ (3 штуки)
Название, задача, что сделали, ссылки на код и демо.

ОБРАЗОВАНИЕ И КУРСЫ
SkillUp: названия курсов и годы.

Совет: одна страница, без лишних слов, результаты в цифрах.` },
  { id: "iv", title: "Вопросы для подготовки к собеседованию", course: BASE_COURSE, lesson: 0, text: `1. Чем let отличается от const и var?
2. Что такое замыкание и где оно полезно?
3. Как работает useEffect и когда нужен массив зависимостей?
4. Чем Grid отличается от Flexbox?
5. Что такое семантическая вёрстка и зачем она нужна?
6. Как вы проверяете доступность интерфейса?
7. Расскажите о проекте, которым гордитесь: задача, решение, результат.
8. Как вы работаете с ветками и ревью в Git?` },
];

// Сдачи заданий: [студент, курс, индекс урока, текст, оценка|null, отзыв]
const SUBMISSIONS: [string, string, number, string, number | null, string][] = [
  ["denis@skillup.ru", "py", 2, "def area(w, h):\n    return w * h\nprint(area(3, 4))", null, ""],
  ["lena@skillup.ru", "py", 1, "for i in range(1, 11):\n    print(f'7 x {i} = {7 * i}')", null, ""],
  ["anna@skillup.ru", "js", 0, "const squares = (arr) => arr.filter(n => n % 2 === 0).map(n => n * n);", null, ""],
  ["maxim@skillup.ru", "sql", 2, "SELECT c.name, COALESCE(SUM(o.total), 0) FROM clients c LEFT JOIN orders o ON o.client_id = c.id GROUP BY c.name;", null, ""],
  ["alina@skillup.ru", "fg", 0, "Ссылка на файл Figma: карточка товара на auto layout с вариантами ширины.", null, ""],
  ["sofia@skillup.ru", "git", 2, "PR #14 в учебном репозитории: добавил описание и ссылку на задачу.", 95, "Отличный PR: понятное описание и небольшой размер. Так держать."],
  ["anna@skillup.ru", "py", 0, "name = 'Анна'; age = 24\nprint(f'Привет, {name}! Тебе {age}.')", 90, "Хорошо, f-строка использована верно."],
  ["student@skillup.ru", "py", 1, "for i in range(1, 11):\n    print(7 * i)", 78, "Работает. В следующий раз выведите и множитель, так таблица читается лучше."],
  ["lena@skillup.ru", "web", 1, "Галерея из шести карточек на Grid, три колонки, gap: 16px.", 85, "Хорошая сетка. Добавьте адаптивность для телефона."],
  ["artem@skillup.ru", "py", 0, "name = 'Артём'\nprint('Привет', name)", 55, "Задание выполнено частично: добавьте возраст и используйте f-строку."],
];

// ------------------------------------------------------------------ помощники
const dayMs = 24 * 3600 * 1000;
const at = (offsetDays: number, hhmm: string): Date => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(h, m, 0, 0);
  return d;
};
const utcDay = (offset: number): Date => {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate() + offset));
};

function toQuestion(q: Q) {
  const letters = "abcdefgh";
  if (q.t === "c" || q.t === "x") {
    const correct = Array.isArray(q.a) ? q.a : [q.a as string];
    return {
      type: q.t === "c" ? ("SINGLE_CHOICE" as const) : ("MULTIPLE_CHOICE" as const),
      prompt: q.q,
      points: 1,
      payload: { options: (q.o || []).map((text, i) => ({ id: letters[i], text, isCorrect: correct.includes(text) })) },
    };
  }
  if (q.t === "m") {
    return {
      type: "MATCHING" as const,
      prompt: q.q,
      points: 1,
      payload: { matchingPairs: (q.m || []).map(([l, r], i) => ({ leftId: `l${i + 1}`, leftText: l, rightId: `r${i + 1}`, rightText: r })) },
    };
  }
  return { type: "OPEN_ANSWER" as const, prompt: q.q, points: 1, payload: { correctAnswers: q.a as string[], caseSensitive: false } };
}

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);
  const report: Record<string, number> = {};
  const bump = (k: string, n = 1) => (report[k] = (report[k] || 0) + n);

  // --- пользователи
  const users = new Map<string, { id: string; fullName: string }>();
  for (const t of TEACHERS) {
    const u = await prisma.user.upsert({ where: { email: t.email }, update: {}, create: { email: t.email, passwordHash, fullName: t.name, role: "TEACHER" } });
    users.set(t.email, u);
  }
  for (const s of STUDENTS) {
    const before = await prisma.user.findUnique({ where: { email: s.email } });
    const u = await prisma.user.upsert({ where: { email: s.email }, update: {}, create: { email: s.email, passwordHash, fullName: s.name, role: "STUDENT" } });
    users.set(s.email, u);
    if (!before) bump("студентов");
  }
  const admin = await prisma.user.findUnique({ where: { email: "admin@skillup.ru" } });

  // --- курсы, модули, уроки
  const courses = new Map<string, { id: string; title: string; lessons: { id: string; title: string }[] }>();
  const loadLessons = async (id: string) => {
    const mods = await prisma.module.findMany({ where: { courseId: id }, orderBy: { orderNum: "asc" }, include: { lessons: { orderBy: { orderNum: "asc" } } } });
    return mods.flatMap((m) => m.lessons.map((l) => ({ id: l.id, title: l.title })));
  };
  for (const c of COURSES) {
    let course = await prisma.course.findFirst({ where: { title: c.title } });
    if (!course) {
      course = await prisma.course.create({
        data: {
          title: c.title, description: c.description, track: c.track, teacherId: users.get(c.teacher)!.id,
          modules: {
            create: c.modules.map((m, mi) => ({
              title: m.title, orderNum: mi + 1,
              lessons: { create: m.lessons.map((l, li) => ({ title: l.title, orderNum: li + 1, durationLabel: l.dur, content: `${l.text}\n\n${l.points.split("|").map((p) => `• ${p}`).join("\n")}\n\nПрактика: ${l.task}` })) },
            })),
          },
        },
      });
      bump("курсов");
    }
    courses.set(c.key, { id: course.id, title: course.title, lessons: await loadLessons(course.id) });
  }
  const baseCourse = await prisma.course.findFirst({ where: { title: BASE_COURSE } });
  if (baseCourse) courses.set(BASE_COURSE, { id: baseCourse.id, title: baseCourse.title, lessons: await loadLessons(baseCourse.id) });
  const course = (key: string) => courses.get(key);

  // --- задания по урокам (по одному на урок из конспекта)
  for (const c of COURSES) {
    const cc = course(c.key)!;
    const flat = c.modules.flatMap((m) => m.lessons);
    for (let i = 0; i < flat.length; i++) {
      const lessonId = cc.lessons[i]?.id;
      if (!lessonId) continue;
      const title = `Задание: ${flat[i].title}`;
      if (await prisma.assignment.findFirst({ where: { lessonId, title } })) continue;
      await prisma.assignment.create({ data: { lessonId, title, description: flat[i].task, maxScore: 100, dueDate: new Date(Date.now() + (7 + i * 3) * dayMs) } });
      bump("заданий");
    }
  }

  // --- тесты
  for (const t of TESTS) {
    const lessonId = course(t.course)?.lessons[t.lesson]?.id;
    if (!lessonId || (await prisma.quiz.findFirst({ where: { lessonId, title: t.title } }))) continue;
    await prisma.quiz.create({ data: { lessonId, title: t.title, passingScore: 70, questions: { create: t.q.map(toQuestion) } } });
    bump("тестов");
  }

  // --- материалы (текстовые файлы в storage/materials)
  const materialsDir = path.join(process.cwd(), "storage", "materials");
  fs.mkdirSync(materialsDir, { recursive: true });
  for (const m of LIB) {
    const lessonId = course(m.course)?.lessons[m.lesson]?.id;
    if (!lessonId || (await prisma.material.findFirst({ where: { lessonId, title: m.title } }))) continue;
    const file = path.join(materialsDir, `lib-${m.id}.txt`);
    fs.writeFileSync(file, `${m.title}\n\n${m.text}\n`, "utf8");
    await prisma.material.create({ data: { lessonId, title: m.title, fileUrl: `/storage/materials/lib-${m.id}.txt`, mimeType: "text/plain", sizeBytes: fs.statSync(file).size } });
    bump("материалов");
  }

  // --- вебинары
  for (const w of WEBINARS) {
    const cc = course(w.course);
    if (!cc) continue;
    const roomName = `skillup-${w.id}`;
    if (await prisma.webinar.findUnique({ where: { roomName } })) continue;
    const start = at(w.o, w.t);
    await prisma.webinar.create({ data: { courseId: cc.id, teacherId: users.get(w.teacher)!.id, title: w.n, roomName, startTime: start, endTime: new Date(start.getTime() + w.min * 60000), isLive: false } });
    bump("вебинаров");
  }

  // --- форум
  for (const f of FORUM) {
    const cc = course(f.course);
    if (!cc || (await prisma.forumThread.findFirst({ where: { courseId: cc.id, title: f.title } }))) continue;
    await prisma.forumThread.create({
      data: { courseId: cc.id, authorId: users.get(f.author)!.id, title: f.title, isResolved: f.ok, posts: { create: f.replies.map(([who, content], i) => ({ authorId: users.get(who)!.id, content, createdAt: new Date(Date.now() - (f.replies.length - i) * 3600000) })) } },
    });
    bump("тем форума");
  }

  // --- записи на курсы, прогресс по урокам
  for (const s of STUDENTS) {
    const uid = users.get(s.email)!.id;
    for (const [key, done] of Object.entries(PROGRESS[s.email] || {})) {
      const cc = course(key);
      if (!cc) continue;
      const total = cc.lessons.length;
      const n = Math.min(done, total);
      const progress = total ? Math.round((n / total) * 100) : 0;
      const exists = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: uid, courseId: cc.id } } });
      if (!exists) {
        await prisma.enrollment.create({ data: { userId: uid, courseId: cc.id, progress, completed: progress >= 100 } });
        bump("записей на курсы");
      }
      for (const l of cc.lessons.slice(0, n)) {
        await prisma.lessonProgress.upsert({ where: { userId_lessonId: { userId: uid, lessonId: l.id } }, update: {}, create: { userId: uid, lessonId: l.id, completed: true } });
      }
    }
  }
  // Мария уже записана на «Основы веб-разработки»; остальные студенты — тоже, для форума и рейтинга.
  if (baseCourse) {
    for (const s of STUDENTS.slice(1, 5)) {
      const userId = users.get(s.email)!.id;
      await prisma.enrollment.upsert({ where: { userId_courseId: { userId, courseId: baseCourse.id } }, update: {}, create: { userId, courseId: baseCourse.id, progress: 0 } });
    }
  }

  // --- результаты тестов (для аналитики и рейтинга)
  for (const s of STUDENTS) {
    const uid = users.get(s.email)!.id;
    let k = 0;
    for (const [key, done] of Object.entries(PROGRESS[s.email] || {})) {
      if (done < 2) continue;
      const quizzes = await prisma.quiz.findMany({ where: { lesson: { module: { course: { id: course(key)?.id } } } } });
      for (const q of quizzes) {
        if (await prisma.quizSubmission.findFirst({ where: { quizId: q.id, studentId: uid } })) continue;
        const score = Math.max(20, Math.min(100, s.base + ((k * 7) % 21) - 10));
        k++;
        await prisma.quizSubmission.create({ data: { quizId: q.id, studentId: uid, score, passed: score >= q.passingScore, answersPayload: {}, submittedAt: new Date(Date.now() - k * dayMs) } });
        bump("результатов тестов");
      }
    }
  }

  // --- сдачи заданий
  for (const [email, key, idx, content, score, feedback] of SUBMISSIONS) {
    const lessonId = course(key)?.lessons[idx]?.id;
    if (!lessonId) continue;
    const assignment = await prisma.assignment.findFirst({ where: { lessonId } });
    const studentId = users.get(email)!.id;
    if (!assignment || (await prisma.assignmentSubmission.findUnique({ where: { assignmentId_studentId: { assignmentId: assignment.id, studentId } } }))) continue;
    await prisma.assignmentSubmission.create({
      data: { assignmentId: assignment.id, studentId, content, status: score == null ? "SUBMITTED" : "GRADED", score, feedback: feedback || null, gradedAt: score == null ? null : new Date(Date.now() - dayMs) },
    });
    bump("сдач заданий");
  }

  // --- серия активности, практика, события
  const labTasks = await prisma.labTask.findMany();
  const events = await prisma.event.findMany({ orderBy: { startAt: "asc" } });
  for (const [i, s] of STUDENTS.entries()) {
    const userId = users.get(s.email)!.id;
    for (let d = 1; d <= s.streak; d++) {
      await prisma.activityDay.upsert({ where: { userId_day: { userId, day: utcDay(-d) } }, update: {}, create: { userId, day: utcDay(-d) } });
    }
    for (const code of s.lab) {
      const task = labTasks.find((t) => t.code === code);
      if (task) await prisma.labCompletion.upsert({ where: { taskId_userId: { taskId: task.id, userId } }, update: {}, create: { taskId: task.id, userId } });
    }
    for (const e of events.slice(0, (i % 3) + 1)) {
      await prisma.eventRsvp.upsert({ where: { eventId_userId: { eventId: e.id, userId } }, update: {}, create: { eventId: e.id, userId } });
    }
  }

  // --- уведомления Марии
  const maria = users.get("student@skillup.ru")!.id;
  if ((await prisma.notification.count({ where: { userId: maria } })) < 3) {
    const web = await prisma.webinar.findUnique({ where: { roomName: "skillup-u1" } });
    await prisma.notification.createMany({
      data: [
        { userId: maria, type: "WEBINAR_NEW", title: "Новый вебинар: Разбор домашних заданий по Python", body: "Сегодня в 19:00", link: web ? `/webinars/${web.id}` : null },
        { userId: maria, type: "ASSIGNMENT_GRADED", title: "Задание проверено: Условия и циклы", body: "Оценка: 78/100. Отзыв: Работает. В следующий раз выведите и множитель.", link: "/courses", isRead: true },
        { userId: maria, type: "ASSIGNMENT_NEW", title: "Новое задание: Функции", body: "Напишите функцию area(w, h)", link: "/courses" },
      ],
    });
    bump("уведомлений", 3);
  }

  // --- журнал безопасности
  if ((await prisma.auditLog.count()) < 5 && admin) {
    const rows = ["Вход: Администратор, 2FA пройдена", "Курс «HTML и CSS с нуля» опубликован", "Курс «SQL и базы данных» опубликован", "Выдан сертификат: «HTML и CSS с нуля»", "Роль изменена: Александр Громов → Преподаватель"];
    for (const [i, action] of rows.entries()) await prisma.auditLog.create({ data: { userId: admin.id, actor: admin.fullName, action, createdAt: new Date(Date.now() - i * 5400000) } });
    bump("записей журнала", rows.length);
  }

  console.log("Контент добавлен:", report);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
