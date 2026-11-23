import type {
  Course,
  Review,
  Contacts,
  CaptchaData,
  CertificateVerification,
} from '../types/api';

/**
 * Встроенные офлайн-данные для витрины курсов SkillUp.
 * Обеспечивают полную работоспособность приложения на статических хостах
 * (GitHub Pages, file://) и при недоступности бэкенда.
 */
export const FALLBACK_COURSES: Course[] = [
  {
    id: 'demo-python',
    title: 'Python для начинающих',
    track: 0,
    description: 'Переменные, циклы, функции и файлы на практике. Автоматизация рутины и создание консольных утилит.',
    modulesCount: 2,
    lessonsCount: 4,
    studentsCount: 240,
    rating: {
      count: 34,
      average: 4.9,
    },
    teacher: {
      id: 'teacher-1',
      fullName: 'Иван Преподаватель',
      bio: 'Senior Python Developer, 8 лет в разработке и обучении начинающих специалистов.',
    },
    createdAt: '2026-09-01T10:00:00Z',
    modules: [
      {
        id: 'mod-py-1',
        title: 'Модуль 1. Основы синтаксиса',
        orderNum: 1,
        lessons: [
          { id: 'les-py-1', title: 'Переменные, типы данных и ввод/вывод', duration: '24:10', orderNum: 1 },
          { id: 'les-py-2', title: 'Ветвления if/elif/else и циклы for/while', duration: '31:45', orderNum: 2 },
        ],
      },
      {
        id: 'mod-py-2',
        title: 'Модуль 2. Функции и работа с файлами',
        orderNum: 2,
        lessons: [
          { id: 'les-py-3', title: 'Объявление функций, параметры и return', duration: '28:20', orderNum: 3 },
          { id: 'les-py-4', title: 'Списки, словари и менеджер контекста with open()', duration: '35:02', orderNum: 4 },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-py-1',
        rating: 5,
        text: 'Отличный курс для старта! Никакой нудной теории: пишешь код прямо в тренажёре, а наставник разбирает частые ошибки.',
        author: 'Дмитрий С.',
        createdAt: '2026-10-18T14:20:00Z',
      },
    ],
  },
  {
    id: 'demo-figma',
    title: 'UI/UX и Figma',
    track: 1,
    description: 'Композиция, WCAG-контраст, адаптивные сетки, Auto Layout, варианты компонентов и интерактивные прототипы.',
    modulesCount: 2,
    lessonsCount: 3,
    studentsCount: 185,
    rating: {
      count: 28,
      average: 4.9,
    },
    teacher: {
      id: 'teacher-2',
      fullName: 'Елена Миронова',
      bio: 'Lead Product Designer, автор дизайн-систем и практических курсов по веб-доступности.',
    },
    createdAt: '2026-09-05T12:00:00Z',
    modules: [
      {
        id: 'mod-fg-1',
        title: 'Модуль 1. Визуальный язык и правила восприятия',
        orderNum: 1,
        lessons: [
          { id: 'les-fg-1', title: 'Принципы композиции, иерархия и 8pt сетка', duration: '19:30', orderNum: 1 },
          { id: 'les-fg-2', title: 'Цвет, типографика и стандарт контраста WCAG AA (4.5:1)', duration: '26:15', orderNum: 2 },
        ],
      },
      {
        id: 'mod-fg-2',
        title: 'Модуль 2. Интерактивные прототипы в Figma',
        orderNum: 2,
        lessons: [
          { id: 'les-fg-3', title: 'Auto Layout, свойства компонентов и микроанимации Smart Animate', duration: '41:00', orderNum: 3 },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-fg-1',
        rating: 5,
        text: 'Очень сильный блок по Auto Layout и WCAG-контрасту. Сразу применила на работе, макеты стали в разы аккуратнее!',
        author: 'София В.',
        createdAt: '2026-10-22T09:15:00Z',
      },
    ],
  },
  {
    id: 'demo-sql',
    title: 'SQL и базы данных',
    track: 0,
    description: 'Реляционная модель, выборки, фильтрация, JOIN-запросы, группировка GROUP BY, агрегации и основы индексов.',
    modulesCount: 2,
    lessonsCount: 4,
    studentsCount: 210,
    rating: {
      count: 25,
      average: 4.8,
    },
    teacher: {
      id: 'teacher-3',
      fullName: 'Антон Соколов',
      bio: 'Database Architect, эксперт по архитектуре и оптимизации сложных запросов PostgreSQL.',
    },
    createdAt: '2026-09-10T11:00:00Z',
    modules: [
      {
        id: 'mod-sql-1',
        title: 'Модуль 1. Основы SQL-запросов',
        orderNum: 1,
        lessons: [
          { id: 'les-sql-1', title: 'Таблицы, типы данных, SELECT, WHERE и ORDER BY', duration: '22:15', orderNum: 1 },
          { id: 'les-sql-2', title: 'Агрегатные функции COUNT, SUM, AVG и GROUP BY / HAVING', duration: '27:40', orderNum: 2 },
        ],
      },
      {
        id: 'mod-sql-2',
        title: 'Модуль 2. Связи между таблицами',
        orderNum: 2,
        lessons: [
          { id: 'les-sql-3', title: 'Соединения таблиц: INNER, LEFT и FULL OUTER JOIN', duration: '33:10', orderNum: 3 },
          { id: 'les-sql-4', title: 'Подзапросы, транзакции и оптимизация через индексы', duration: '30:50', orderNum: 4 },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-sql-1',
        rating: 5,
        text: 'Наконец-то кристально понял разницу между INNER и LEFT JOIN. Лабораторные задания заставляют подумать головой.',
        author: 'Игорь П.',
        createdAt: '2026-10-25T16:45:00Z',
      },
    ],
  },
  {
    id: 'demo-js',
    title: 'JavaScript и React',
    track: 0,
    description: 'Современный JavaScript (ES6+), функции, промисы, React-компоненты, хуки useState/useEffect и работа с REST API.',
    modulesCount: 2,
    lessonsCount: 3,
    studentsCount: 295,
    rating: {
      count: 42,
      average: 5.0,
    },
    teacher: {
      id: 'teacher-4',
      fullName: 'Дмитрий Карпов',
      bio: 'Frontend Team Lead, специалист по архитектуре React-приложений и дизайн-системам.',
    },
    createdAt: '2026-09-12T15:00:00Z',
    modules: [
      {
        id: 'mod-js-1',
        title: 'Модуль 1. Современный JavaScript',
        orderNum: 1,
        lessons: [
          { id: 'les-js-1', title: 'Синтаксис ES6+, деструктуризация, замыкания и Async/Await', duration: '33:20', orderNum: 1 },
        ],
      },
      {
        id: 'mod-js-2',
        title: 'Модуль 2. Разработка интерфейсов на React',
        orderNum: 2,
        lessons: [
          { id: 'les-js-2', title: 'Компоненты, JSX, props, состояние и события', duration: '29:40', orderNum: 2 },
          { id: 'les-js-3', title: 'Хуки useEffect, useMemo, кастомные хуки и загрузка данных', duration: '38:15', orderNum: 3 },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-js-1',
        rating: 5,
        text: 'После тренажёров кода и живого разбора с наставником собрала первый проект на React.',
        author: 'Анна К.',
        createdAt: '2026-10-29T11:00:00Z',
      },
    ],
  },
  {
    id: 'demo-git',
    title: 'Git и командная разработка',
    track: 0,
    description: 'Ветки, коммиты, разрешение merge-конфликтов, Pull Requests, GitHub и правила ведения опрятного репозитория.',
    modulesCount: 2,
    lessonsCount: 3,
    studentsCount: 170,
    rating: {
      count: 19,
      average: 4.8,
    },
    teacher: {
      id: 'teacher-1',
      fullName: 'Иван Преподаватель',
      bio: 'Senior Python Developer, 8 лет в разработке и обучении начинающих специалистов.',
    },
    createdAt: '2026-09-15T09:30:00Z',
    modules: [
      {
        id: 'mod-git-1',
        title: 'Модуль 1. Локальный контроль версий',
        orderNum: 1,
        lessons: [
          { id: 'les-git-1', title: 'Инициализация репозитория, коммиты, diff и log', duration: '21:00', orderNum: 1 },
          { id: 'les-git-2', title: 'Ветки, переключение checkout/switch и слияние merge', duration: '25:30', orderNum: 2 },
        ],
      },
      {
        id: 'mod-git-2',
        title: 'Модуль 2. Командные процессы и GitHub',
        orderNum: 2,
        lessons: [
          { id: 'les-git-3', title: 'Remote-репозитории, создание PR, ревью и разрешение конфликтов', duration: '32:10', orderNum: 3 },
        ],
      },
    ],
    reviews: [
      {
        id: 'rev-git-1',
        rating: 5,
        text: 'Коротко, наглядно и без лишней воды. Интерактивная практика разрешения конфликтов — то что нужно перед командным проектом!',
        author: 'Артем Д.',
        createdAt: '2026-11-01T17:30:00Z',
      },
    ],
  },
];

/**
 * Встроенные отзывы для карточек доверия.
 */
export const FALLBACK_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    rating: 5,
    text: 'После тренажёров кода и живого разбора с наставником собрала первый проект на React.',
    author: 'Анна К.',
    course: { id: 'demo-js', title: 'JavaScript и React' },
    createdAt: '2026-10-29',
  },
  {
    id: 'rev-2',
    rating: 5,
    text: 'Интерактивные тесты и мгновенная обратная связь экономят недели блужданий по документации. Получил оффер через 2 месяца!',
    author: 'Михаил Т.',
    course: { id: 'demo-python', title: 'Python для начинающих' },
    createdAt: '2026-11-05',
  },
  {
    id: 'rev-3',
    rating: 5,
    text: 'Очень сильный блок по Figma и доступности (WCAG). Диплом с проверяемым QR-кодом сразу добавила в портфолио.',
    author: 'София В.',
    course: { id: 'demo-figma', title: 'UI/UX и Figma' },
    createdAt: '2026-11-12',
  },
];

/**
 * Контактные данные учебного центра.
 */
export const FALLBACK_CONTACTS: Contacts = {
  name: 'Образовательный центр «SkillUp»',
  email: 'info@skillup.ru',
  phone: '+7 (000) 000-00-00',
  address: 'Москва, ул. Цифровая, д. 42 (онлайн-кампус)',
  hours: 'Пн–Пт, 10:00–19:00 (МСК)',
};

/**
 * Эталонные данные демонстрационного сертификата.
 */
export const DEMO_CERTIFICATE: CertificateVerification = {
  valid: true,
  student: 'Мария Студентова',
  course: 'Python для начинающих',
  issuedAt: '2026-10-15 14:30',
};

/**
 * Генерация локального арифметического задания капчи при офлайн-работе.
 */
export function generateOfflineCaptcha(): CaptchaData {
  const a = Math.floor(Math.random() * 16) + 3; // 3..18
  const b = Math.floor(Math.random() * 8) + 2;  // 2..9
  const opType = Math.floor(Math.random() * 3);

  let text = '';
  let answer = 0;

  switch (opType) {
    case 0:
      text = `${a} + ${b}`;
      answer = a + b;
      break;
    case 1:
      text = `${a} − ${b}`;
      answer = a - b;
      break;
    default:
      text = `${b} × ${a}`;
      answer = b * a;
      break;
  }

  const nonce = Math.random().toString(36).substring(2, 10);
  const exp = Date.now() + 5 * 60 * 1000;
  // Кодируем ответ в токен, чтобы проверить его офлайн без раскрытия в явном виде
  const encoded = btoa(String(answer));
  const token = `demo.${nonce}.${exp}.${encoded}`;

  return {
    token,
    question: `Сколько будет ${text}?`,
  };
}

/**
 * Проверка ответа локальной офлайн-капчи.
 */
export function verifyOfflineCaptcha(answer: string | number, token: string): boolean {
  if (!token || answer === undefined || answer === null) {
    return false;
  }

  const cleanAns = String(answer).trim();
  if (!cleanAns) {
    return false;
  }

  if (token.startsWith('demo.')) {
    const parts = token.split('.');
    if (parts.length >= 4) {
      const exp = Number(parts[2]);
      if (Number.isFinite(exp) && Date.now() > exp) {
        return false; // Истёк срок
      }
      try {
        const expected = atob(parts[3]);
        return cleanAns === expected;
      } catch {
        return false;
      }
    }
  }

  // Если токен был 'demo' или произвольный заглушечный, проверяем, что введено число
  return /^-?\d+$/.test(cleanAns);
}

/**
 * Генерация inline SVG cover в base64 для надежного фоллбэка, если картинка не загрузилась.
 */
export function coverFallbackDataUrl(course?: Partial<Course>): string {
  const isDesign = Number(course?.track) === 1;
  const c1 = isDesign ? '%232F4BFF' : '%2314152E';
  const c2 = isDesign ? '%237A5CFF' : '%232F4BFF';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
    `<rect width="800" height="450" fill="url(%23g)"/>` +
    `<circle cx="650" cy="110" r="120" fill="%23FFE45C" opacity=".88"/>` +
    `<rect x="96" y="128" width="280" height="18" rx="9" fill="%23FFFFFF" opacity=".82"/>` +
    `<rect x="96" y="164" width="210" height="12" rx="6" fill="%23FFFFFF" opacity=".45"/>` +
    `<rect x="96" y="214" width="130" height="38" rx="19" fill="%23FFE45C"/>` +
    `</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + svg;
}

/**
 * Определение файла обложки по направлению и названию курса.
 */
export function pickCover(course?: Partial<Course>): string {
  const t = String(course?.title || '').toLowerCase();
  if (t.includes('figma') || t.includes('ux') || Number(course?.track) === 1) {
    return 'img/cover-figma.svg';
  }
  if (t.includes('git')) {
    return 'img/cover-git.svg';
  }
  if (t.includes('sql')) {
    return 'img/cover-sql.svg';
  }
  return 'img/cover-default.svg';
}
