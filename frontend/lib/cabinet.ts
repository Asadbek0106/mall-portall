// The tenant cabinet inside the Mini App (backend/bot/cabinet.py). Pure parts, tested in cabinet.test.ts.
export const INIT_DATA_HEADER = "x-telegram-init-data";
/** Set by TelegramMiniApp when the server says this person is a tenant; it only shows the menu link. */
export const TENANT_FLAG = "tg-tenant";
export const TENANT_EVENT = "tg-tenant-change";

export type CabinetStore = {
  name: string;
  phone: string;
  telegram: string;
  working_hours_uz: string | null;
  working_hours_ru: string | null;
};
export type CabinetProduct = { id: number; name: string; price: number | null; in_stock: boolean; is_published: boolean };
export type CabinetPromotion = {
  id: number;
  title_uz: string | null;
  title_ru: string | null;
  conditions_uz: string | null;
  conditions_ru: string | null;
  start: string; // YYYY-MM-DD, the last day included
  end: string;
  is_published: boolean;
};
export type CabinetData = { store: CabinetStore; products: CabinetProduct[]; promotions: CabinetPromotion[] };
export type RequestKind = "product_new" | "product_price" | "product_stock" | "promo_new" | "promo_edit" | "store_info";
export type RequestStatus = "pending" | "approved" | "rejected" | "applied";
export type CabinetRequest = {
  id: number;
  created_at: string;
  kind: RequestKind;
  what: string;
  status: RequestStatus;
  review_note: string;
};

const ALLOWED: [method: string, path: RegExp][] = [
  ["GET", /^$/],
  ["GET", /^requests$/],
  ["PATCH", /^store$/],
  ["POST", /^products$/],
  ["PATCH", /^products\/\d{1,18}$/],
  ["POST", /^promotions$/],
  ["PATCH", /^promotions\/\d{1,18}$/],
];

/** The proxy forwards only these calls, so it can never be used to reach another backend address. */
export function isAllowed(method: string, path: string): boolean {
  return ALLOWED.some(([m, re]) => m === method && re.test(path));
}

/** "45 000" -> 45000; empty -> null (no price shown); anything else -> undefined (not a price). */
export function parsePrice(text: string): number | null | undefined {
  const digits = text.replace(/\s/g, "");
  if (!digits) return null;
  if (!/^\d{1,10}$/.test(digits)) return undefined;
  const price = Number(digits);
  return price <= 2_147_483_647 ? price : undefined;
}

/** "@lola" and "https://t.me/lola" -> "lola": people paste all three, the site stores the bare name. */
export function cleanTelegram(text: string): string {
  return text.trim().replace(/^(?:https?:\/\/)?t\.me\//i, "").replace(/^@/, "");
}

/** Browsers send form line breaks as \r\n; the same text must not look edited. */
export function cleanText(value: string): string {
  return value.replace(/\r\n/g, "\n").trim();
}

/** Only the fields that differ from what is saved, so an edit never sends back an old value the tenant did not touch. */
export function changedOnly<V extends object>(body: V, saved: { [K in keyof V]: unknown }): Partial<V> {
  const same = (a: unknown, b: unknown) =>
    typeof a === "string" ? a === cleanText(typeof b === "string" ? b : "") : a === b;
  return Object.fromEntries(Object.entries(body).filter(([key, value]) => !same(value, saved[key as keyof V]))) as Partial<V>;
}

/** 2027-01-05 -> 05.01.2027 */
export function showDay(iso: string): string {
  return iso.split("-").reverse().join(".");
}
