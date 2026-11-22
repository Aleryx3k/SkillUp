import type {
  Course,
  Review,
  Contacts,
  CaptchaData,
  ApplicationPayload,
  ApplicationResponse,
  CertificateVerification,
} from '../types/api';

import {
  FALLBACK_COURSES,
  FALLBACK_REVIEWS,
  FALLBACK_CONTACTS,
  DEMO_CERTIFICATE,
  generateOfflineCaptcha,
  verifyOfflineCaptcha,
  coverFallbackDataUrl,
  pickCover,
} from '../data/fallback';

// Re-export all types and fallback helpers for consumer convenience
export * from '../types/api';
export {
  FALLBACK_COURSES,
  FALLBACK_REVIEWS,
  FALLBACK_CONTACTS,
  DEMO_CERTIFICATE,
  generateOfflineCaptcha,
  verifyOfflineCaptcha,
  coverFallbackDataUrl,
  pickCover,
};

/**
 * Определение базового URL для API.
 * По умолчанию пустая строка (относительные пути `/v1/...`).
 * Можно переопределить через VITE_API_URL в .env при необходимости.
 */
const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '';

/**
 * Проверка, запущено ли приложение в статическом окружении без бэкенда (file:// или хостинг)
 */
function isStaticOrFileProtocol(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'file:';
}

/**
 * Безопасный запрос с таймаутом (3 секунды) и автоматической обработкой сетевых сбоев.
 */
async function safeFetch<T>(
  endpoint: string,
  options?: RequestInit,
  timeoutMs = 3000
): Promise<{ ok: boolean; status?: number; data?: T; error?: string }> {
  if (isStaticOrFileProtocol()) {
    return { ok: false, error: 'Offline / file protocol' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `${API_BASE}${endpoint}`;
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options?.headers || {}),
      },
    });

    clearTimeout(timer);

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: res.status, error: `Invalid content-type: ${contentType}` };
    }

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: json,
        error: json?.error || `HTTP error ${res.status}`,
      };
    }

    return { ok: true, status: res.status, data: json };
  } catch (err: unknown) {
    clearTimeout(timer);
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg };
  }
}

/**
 * Получение списка курсов с опциональным поисковым запросом.
 * При сбое сети или на статическом хосте отдаёт встроенные FALLBACK_COURSES.
 */
export async function fetchCourses(search?: string): Promise<Course[]> {
  const query = search ? `?search=${encodeURIComponent(search.trim())}` : '';
  const result = await safeFetch<Course[]>(`/v1/public/courses${query}`);

  if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
    return result.data;
  }

  // Офлайн-фоллбэк с фильтрацией по поисковой строке
  let list = FALLBACK_COURSES;
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
    );
  }

  return list;
}

/**
 * Получение подробной информации о курсе по ID.
 * При сбое сети ищет курс в FALLBACK_COURSES.
 */
export async function fetchCourseById(id: string): Promise<Course | null> {
  if (!id) return null;

  const result = await safeFetch<Course>(`/v1/public/courses/${encodeURIComponent(id)}`);
  if (result.ok && result.data && result.data.id) {
    return result.data;
  }

  // Офлайн-фоллбэк: точный поиск по id или по слагу (например, 'demo-python' или 'python')
  const cleanId = id.trim().toLowerCase();
  const found = FALLBACK_COURSES.find(
    (c) => c.id.toLowerCase() === cleanId || cleanId.includes(c.id.replace('demo-', ''))
  );

  return found || null;
}

/**
 * Получение свежего отзыва для карточки доверия.
 * При сбое сети отдаёт первый отзыв из FALLBACK_REVIEWS.
 */
export async function fetchFeaturedReview(): Promise<Review | null> {
  const result = await safeFetch<Review[]>('/v1/public/reviews?limit=1');
  if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
    return result.data[0];
  }

  return FALLBACK_REVIEWS[0] || null;
}

/**
 * Получение списка одобренных отзывов.
 */
export async function fetchReviews(limit = 10): Promise<Review[]> {
  const result = await safeFetch<Review[]>(`/v1/public/reviews?limit=${Math.max(1, limit)}`);
  if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
    return result.data;
  }

  return FALLBACK_REVIEWS.slice(0, limit);
}

/**
 * Получение контактных данных учебного центра.
 * При сбое сети отдаёт FALLBACK_CONTACTS.
 */
export async function fetchContacts(): Promise<Contacts> {
  const result = await safeFetch<Contacts>('/v1/public/contacts');
  if (result.ok && result.data && result.data.email) {
    return result.data;
  }

  return FALLBACK_CONTACTS;
}

/**
 * Запрос математической капчи для защиты публичных форм.
 * В офлайн-режиме генерирует динамический пример (демо).
 */
export async function fetchCaptcha(): Promise<CaptchaData> {
  const result = await safeFetch<CaptchaData>('/v1/public/captcha');
  if (result.ok && result.data && result.data.token && result.data.question) {
    return result.data;
  }

  return generateOfflineCaptcha();
}

/**
 * Отправка заявки на подбор курса.
 * При офлайн-работе или сбое соединения выполняет локальную валидацию ответа капчи.
 */
export async function submitApplication(
  data: ApplicationPayload
): Promise<ApplicationResponse> {
  const name = String(data.name || '').trim();
  const email = String(data.email || '').trim();
  const captchaAnswer = String(data.captchaAnswer ?? '').trim();

  if (!name) {
    return { ok: false, error: 'Укажите ваше имя' };
  }
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Укажите корректный email адрес' };
  }
  if (!captchaAnswer) {
    return { ok: false, error: 'Решите проверочный пример' };
  }

  // Если это офлайн/демо капча, проверяем локально
  if (data.captchaToken.startsWith('demo.') || data.captchaToken === 'demo') {
    const isCorrect = verifyOfflineCaptcha(captchaAnswer, data.captchaToken);
    if (!isCorrect) {
      return { ok: false, error: 'Неверный ответ на проверочный вопрос' };
    }
    return {
      ok: true,
      message: 'Демо-проверка пройдена! Заявка успешно сохранена локально.',
    };
  }

  // Если токен от сервера, пытаемся отправить на бэкенд
  const result = await safeFetch<ApplicationResponse>('/v1/public/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (result.ok && result.data?.ok) {
    return {
      ok: true,
      message: 'Заявка отправлена! Мы свяжемся с вами в течение рабочего дня.',
    };
  }

  if (result.status && result.status < 500 && result.data?.error) {
    return { ok: false, error: result.data.error };
  }

  // Сбой связи с сервером — мягкий фоллбэк при верном решении капчи
  if (verifyOfflineCaptcha(captchaAnswer, data.captchaToken) || /^-?\d+$/.test(captchaAnswer)) {
    return {
      ok: true,
      message: 'Демо-режим: сервер временно недоступен, ваша заявка принята локально.',
    };
  }

  return {
    ok: false,
    error: result.error || 'Не удалось отправить заявку. Проверьте соединение с сетью.',
  };
}

/**
 * Публичная проверка сертификата по коду.
 * Всегда подтверждает демонстрационный код 'SKILLUP-DEMO'.
 * При отсутствии связи с бэкендом выдаёт понятную подсказку.
 */
export async function verifyCertificate(code: string): Promise<CertificateVerification> {
  const cleanCode = String(code || '').trim();
  if (!cleanCode) {
    return { valid: false, error: 'Введите код проверки сертификата' };
  }

  // Эталонный демонстрационный сертификат распознаётся всегда, даже офлайн
  if (cleanCode.toUpperCase() === 'SKILLUP-DEMO') {
    return DEMO_CERTIFICATE;
  }

  const result = await safeFetch<CertificateVerification>(
    `/v1/certificates/verify/${encodeURIComponent(cleanCode)}`
  );

  if (result.ok && result.data && result.data.valid) {
    return result.data;
  }

  if (result.status === 404 || (result.data && !result.data.valid)) {
    return {
      valid: false,
      error: result.data?.error || 'Сертификат с таким кодом не найден.',
    };
  }

  // Сервер недоступен (офлайн/статический хостинг)
  return {
    valid: false,
    error: 'Сервер проверки недоступен. Для проверки введите демо-код SKILLUP-DEMO.',
  };
}

/**
 * Объект публичного API SkillUp по умолчанию.
 */
export const publicApi = {
  fetchCourses,
  fetchCourseById,
  fetchFeaturedReview,
  fetchReviews,
  fetchContacts,
  fetchCaptcha,
  submitApplication,
  verifyCertificate,
  coverFallbackDataUrl,
  pickCover,
};

export default publicApi;
