/**
 * Calls to the Django staff API through this app's own /api/admin proxy (next.config.ts), so the session and
 * CSRF cookies are first-party. The session cookie is httpOnly (JavaScript never sees it); only the CSRF
 * token is read from document.cookie and sent back in a header, as Django expects.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public data: Record<string, unknown>,
  ) {
    super(`API ${status}`);
  }
}

export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export function csrfFromCookie(cookie: string): string {
  const match = cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith("csrftoken="));
  return match ? decodeURIComponent(match.slice("csrftoken=".length)) : "";
}

/** ?a=1&b=x without empty values: query({ q: "", page: 2 }) -> "?page=2" */
export function query(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== "" && value !== null && value !== undefined) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** DRF errors {"field": ["message"]} -> {"field": "message"}; "non_field_errors" and "detail" go to "_". */
export function fieldErrors(data: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(data ?? {})) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first !== "string") continue;
    out[key === "non_field_errors" || key === "detail" ? "_" : key] = first;
  }
  return out;
}

async function ensureCsrf(): Promise<string> {
  let token = csrfFromCookie(document.cookie);
  if (!token) {
    await fetch("/api/admin/auth/csrf", { credentials: "same-origin" });
    token = csrfFromCookie(document.cookie);
  }
  return token;
}

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; form?: FormData };

export async function api<T>(path: string, { method = "GET", body, form }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (method !== "GET") headers["X-CSRFToken"] = await ensureCsrf();
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(`/api/admin/${path}`, {
    method,
    headers,
    credentials: "same-origin",
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  if (response.status === 204) return null as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data);
  return data as T;
}

/** Every page of a list (for selects: stores, zones). */
export async function apiAll<T>(path: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page < 50; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const data = await api<Page<T> | T[]>(`${path}${sep}page=${page}&page_size=100`);
    if (Array.isArray(data)) return data;
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}
