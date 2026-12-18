// Same rules as the public site (frontend/lib/locale.ts): /uz and /ru, Uzbek is the main language.
export const LOCALES = ["uz", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "uz";

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** Russian if the browser's first preferred language is Russian, otherwise Uzbek. */
export function pickLocale(acceptLanguage: string | null): Locale {
  const first = (acceptLanguage ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("ru") ? "ru" : DEFAULT_LOCALE;
}

/** Same path in the other language: /uz/stores?q=x -> /ru/stores?q=x */
export function switchLocalePath(pathname: string, target: Locale): string {
  const parts = pathname.split("/");
  if (parts.length > 1 && isLocale(parts[1])) parts[1] = target;
  else parts.splice(1, 0, target);
  return parts.join("/") || `/${target}`;
}
