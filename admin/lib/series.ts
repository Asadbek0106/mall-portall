/**
 * Analytics rows come only for periods that had events (backend analytics/reports.py). A time chart must show
 * the empty periods too, as 0, or the gaps would be hidden. All dates are in Tashkent time (UTC+5, no DST).
 */
export type Period = "day" | "week" | "month";
export const COUNTS: Record<Period, number> = { day: 14, week: 12, month: 12 }; // same as reports.PERIODS

const OFFSET = 5 * 60 * 60 * 1000;

/** "2026-12-18" for a moment, in Tashkent time. */
export function tashkentDay(iso: string): string {
  return new Date(new Date(iso).getTime() + OFFSET).toISOString().slice(0, 10);
}

function step(day: string, period: Period, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  if (period === "day") d.setUTCDate(d.getUTCDate() + n);
  else if (period === "week") d.setUTCDate(d.getUTCDate() + 7 * n);
  else d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}

/** One point per period from `since`, oldest first; a period without a row gets 0. */
export function fillBuckets<R extends { bucket: string }>(rows: R[], since: string, period: Period, value: (row: R) => number) {
  const byDay = new Map(rows.map((row) => [tashkentDay(row.bucket), value(row)]));
  const first = tashkentDay(since);
  return Array.from({ length: COUNTS[period] }, (_, i) => {
    const day = step(first, period, i);
    return { day, value: byDay.get(day) ?? 0 };
  });
}

/** Clean axis maximum: 0..max rounded up to 1, 2 or 5 × 10^n, and its ticks. */
export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  // Counts are whole numbers: never a 0.5 tick.
  const unit = Math.max(1, [1, 2, 5, 10].map((m) => m * pow).find((u) => u >= raw) ?? raw);
  const top = Math.ceil(max / unit) * unit;
  return Array.from({ length: Math.round(top / unit) + 1 }, (_, i) => Math.round(i * unit * 1e6) / 1e6);
}

/** 1 284 / 12,9K style: full under 10 000, compact above. */
export function compact(n: number, lang: string): string {
  const locale = lang === "ru" ? "ru-RU" : "uz-UZ";
  if (Math.abs(n) < 10000) return new Intl.NumberFormat("ru-RU").format(n).replace(/\u00a0/g, " ");
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
