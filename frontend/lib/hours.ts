// "Open now" from the working hours staff type as free text. Shown only when the text is one range for every day;
// anything else ("Du–Ju ...", two ranges, a day off) gives null, because a wrong badge is worse than none.
import { isWithinHours, minutesInMallZone, toMinutes } from "./demo3d/status";
import type { Translated } from "./locale";

const DAILY = /^(?:(?:har kuni|ежедневно)[\s,:]*)?(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})$/i;

export function parseDailyHours(text: string): { open: string; close: string } | null {
  const m = DAILY.exec(text.trim());
  if (!m) return null;
  const open = m[1];
  const close = m[2] === "24:00" ? "00:00" : m[2];
  return Number.isNaN(toMinutes(open)) || Number.isNaN(toMinutes(close)) ? null : { open, close };
}

/** null = unknown: show no badge. The Uzbek text is the main one; Russian counts only when it is empty. */
export function isOpenNow(hours: Translated, now: Date): boolean | null {
  const parsed = parseDailyHours(hours.uz.trim() || hours.ru);
  return parsed && isWithinHours(parsed, minutesInMallZone(now));
}
