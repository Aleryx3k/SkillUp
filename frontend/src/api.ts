export const API = "/v1";

export function getToken() {
  return localStorage.getItem("skillup_token");
}

export function setSession(token: string, user: unknown) {
  localStorage.setItem("skillup_token", token);
  localStorage.setItem("skillup_user", JSON.stringify(user));
}

export function setStoredUser(user: unknown) {
  localStorage.setItem("skillup_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("skillup_token");
  localStorage.removeItem("skillup_user");
}

export function getUser<T>() {
  const raw = localStorage.getItem("skillup_user");
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Ошибка запроса");
  return data as T;
}

export async function upload<T>(path: string, form: FormData): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Ошибка загрузки файла");
  return data as T;
}
