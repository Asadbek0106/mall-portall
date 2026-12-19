/**
 * Why a login step failed, as text in the page language. The backend sends a `code`
 * (adminapi/auth.py LOGIN_FAILURES, "wrong_code"; config/errors.py "database_unavailable");
 * the rest is read from the HTTP status.
 */
import { ApiError } from "./api";

export type AuthErrorTexts = {
  failures: Record<string, string>;
  tooMany: string;
  csrf: string;
  database: string;
  server: string;
  network: string;
  unknown: string;
};

export function authErrorText(err: unknown, t: AuthErrorTexts): string {
  if (!(err instanceof ApiError)) return t.network; // fetch itself failed: no connection to the panel
  const code = typeof err.data.code === "string" ? err.data.code : "";
  if (code === "database_unavailable") return t.database;
  if (code && t.failures[code]) return t.failures[code];
  if (err.status === 429) return t.tooMany;
  if (err.status === 403) return t.csrf; // login and code steps answer 403 only for a missing/old CSRF token
  if (err.status >= 500) return t.server; // the backend is down or failed (the proxy got no JSON from Django)
  return t.unknown;
}
