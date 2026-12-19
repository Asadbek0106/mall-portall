/**
 * Password rule failures from the backend (adminapi/passwords.py) as text in the page language.
 * Codes: password_too_short:8, password_too_common, password_entirely_numeric, password_too_similar:username,
 * password_required, wrong_old_password. Anything else is shown as it came.
 */
import { ApiError } from "./api";
import { fill } from "./i18n";

export type PasswordTexts = { rules: Record<string, string>; fields: Record<string, string> };

function one(value: string, t: PasswordTexts): string {
  const [code, param = ""] = value.split(/:(.*)/s);
  const text = t.rules[code];
  if (!text) return value;
  return fill(text, { min: param, field: t.fields[param] ?? t.fields.other });
}

/** All problems of one field, joined into one message (the form shows one line under the field). */
export function passwordErrorText(value: unknown, t: PasswordTexts): string {
  const list = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  return list
    .filter((v): v is string => typeof v === "string")
    .map((v) => one(v, t))
    .join(" ");
}

/** Replaces the given fields of a form's errors with translated password text, when the API sent them. */
export function withPasswordErrors(errors: Record<string, string>, err: unknown, keys: string[], t: PasswordTexts): Record<string, string> {
  if (!(err instanceof ApiError)) return errors;
  const out = { ...errors };
  for (const key of keys) {
    if (err.data[key] !== undefined) out[key] = passwordErrorText(err.data[key], t);
  }
  return out;
}
