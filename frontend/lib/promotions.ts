import type { Promotion } from "./api";
import { fill } from "./fill";
import type { Locale } from "./locale";

const DAY_MS = 86_400_000;
/** "N days left" shows only this close to the end (developer, 2026-12-26). */
export const DAYS_LEFT_SHOWN = 7;

/** The date in the mall's time zone as a whole-day number, so two dates can be subtracted. */
function tashkentDay(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day")) / DAY_MS;
}

/**
 * Whole days from today to the promotion's last day, in Tashkent's calendar: 0 = it ends today.
 * null once it is over. ends_at is the first moment it is over (2 January 00:00 = "until 1 January").
 */
export function promoDaysLeft(endsAt: string, now: Date): number | null {
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end) || now.getTime() >= end) return null;
  return tashkentDay(new Date(end - 1)) - tashkentDay(now);
}

type DaysLeftTexts = { endsToday: string; daysLeft: Record<"one" | "few" | "many" | "other", string> };

/** "3 kun qoldi" / "Осталось 3 дня"; "Bugun tugaydi" on the last day; nothing when more than a week is left. */
export function daysLeftText(days: number, lang: Locale, t: DaysLeftTexts): string | null {
  if (days < 0 || days > DAYS_LEFT_SHOWN) return null;
  if (days === 0) return t.endsToday;
  const form = new Intl.PluralRules(lang === "ru" ? "ru-RU" : "uz-UZ").select(days);
  const template = form in t.daysLeft ? t.daysLeft[form as keyof DaysLeftTexts["daysLeft"]] : t.daysLeft.other;
  return fill(template, { count: days });
}

/**
 * The promotions still running. A cached page may hold one that ended after it was built, so the browser drops it.
 * now = null (the server, or before the browser ran): everything stays, the API sent only active ones.
 */
export function activePromotions(list: Promotion[], now: Date | null): Promotion[] {
  if (!now) return list;
  return list.filter((p) => promoDaysLeft(p.ends_at, now) !== null);
}
