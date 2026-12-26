import type { Locale } from "./locale";

/**
 * "21-dekabr" in the mall's own time zone. Without timeZone the text depends on the machine: Vercel runs in UTC, where
 * 21 December 00:00 in Tashkent is still the 20th.
 */
export function formatDay(iso: string | Date, lang: Locale): string {
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", {
    timeZone: "Asia/Tashkent",
    day: "numeric",
    month: "long",
  }).format(new Date(iso));
}

/** The last day of a promotion. ends_at is the first moment it is over: 2 January 00:00 means "until 1 January". */
export function formatLastDay(endsAt: string, lang: Locale): string {
  return formatDay(new Date(new Date(endsAt).getTime() - 1), lang);
}

/**
 * "18-dekabr – 29-dekabr" for each promotion, keyed by id. Made on the server: browsers lack Uzbek month names
 * (Chrome formats uz-UZ as "M12 18"), so cards drawn in the browser get this ready text.
 */
export function promoPeriods(
  list: { id: number; starts_at: string; ends_at: string }[],
  lang: Locale,
  template: string,
): Record<number, string> {
  return Object.fromEntries(
    list.map((p) => [p.id, template.replace("{start}", formatDay(p.starts_at, lang)).replace("{end}", formatLastDay(p.ends_at, lang))]),
  );
}
