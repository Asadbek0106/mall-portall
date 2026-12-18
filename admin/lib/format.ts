import type { Locale } from "./locale";

const TZ = "Asia/Tashkent"; // the mall's time, whatever the staff computer's setting

export function formatDateTime(iso: string | null | undefined, lang: Locale): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", {
    timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

export function formatDate(iso: string | null | undefined, lang: Locale): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

/** ISO from the API -> value for <input type="datetime-local"> in Tashkent time (UTC+5, no daylight saving). */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + 5 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value (Tashkent time) -> ISO with the +05:00 offset for the API. */
export function fromLocalInput(value: string): string | null {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+05:00` : null;
}

/** A value in the moderation comparison: yes/no, numbers with spaces, ISO dates, nested {title, ...}. */
export function formatValue(value: unknown, lang: Locale, yes: string, no: string): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? yes : no;
  if (typeof value === "number") return new Intl.NumberFormat("ru-RU").format(value).replace(/\u00a0/g, " ");
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return formatDateTime(value, lang);
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** A slug from a store name: "Bahor Beauty" -> "bahor-beauty" (oʻ, gʻ -> o, g). */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ʻʼ'`’‘]/g, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

/** "A blok, 2-qavat" from a floor and the page's floorLabel text. */
export function floorName(floor: { building_code: string | null; number: number }, label: string): string {
  return label.replace("{building}", floor.building_code ?? "—").replace("{number}", String(floor.number));
}
