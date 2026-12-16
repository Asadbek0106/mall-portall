// Shop status from opening hours. Always computed in Tashkent time, whatever the visitor's phone clock zone is.
import type { Hours, Shop } from "./data";

export type ShopStatus = "open" | "closed_now" | "temporarily_closed";

export const MALL_TIME_ZONE = "Asia/Tashkent";

/** "10:30" -> 630. Returns NaN for a malformed value. */
export function toMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return NaN;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : NaN;
}

/** Minutes since midnight in the mall's time zone. */
export function minutesInMallZone(now: Date, timeZone = MALL_TIME_ZONE): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

/** Open at the start minute, closed at the end minute. close < open = closes after midnight; open == close = 24 h. */
export function isWithinHours(hours: Hours, minutes: number): boolean {
  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  if (Number.isNaN(open) || Number.isNaN(close)) return false;
  if (open === close) return true;
  if (open < close) return minutes >= open && minutes < close;
  return minutes >= open || minutes < close;
}

/** "Vaqtincha yopiq" wins over the hours: an admin flag, not a clock fact. */
export function shopStatus(shop: Pick<Shop, "hours" | "temporarilyClosed">, now: Date): ShopStatus {
  if (shop.temporarilyClosed) return "temporarily_closed";
  return isWithinHours(shop.hours, minutesInMallZone(now)) ? "open" : "closed_now";
}
