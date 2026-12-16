// Server-side only: API_URL is a private variable (no NEXT_PUBLIC_ prefix), the browser never calls Django.
import type { Translated } from "./locale";

export type Category = { slug: string; name: Translated };
export type Zone = { code: string; store: string | null };
export type Floor = { number: number; name: Translated; svg_file: string; zones: Zone[] };
export type StoreSummary = {
  slug: string;
  name: string;
  categories: string[];
  floor: number | null;
  zone: string | null;
  product_types: Translated;
  working_hours: Translated;
  phone: string;
  telegram: string;
  photo_url: string;
};
export type Promotion = {
  id: number;
  title: Translated;
  conditions: Translated;
  starts_at: string;
  ends_at: string;
  store: { slug: string; name: string } | null;
  banner_url: string;
};
export type StoreDetail = StoreSummary & { description: Translated; promotions: Promotion[] };

// Pages are rebuilt at most once a minute (ISR). On-demand revalidation comes with the deploy step.
const REVALIDATE_SECONDS = 60;

export class ApiError extends Error {}

async function get<T>(path: string): Promise<T | null> {
  const base = process.env.API_URL;
  if (!base) throw new ApiError("API_URL is not set");
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { next: { revalidate: REVALIDATE_SECONDS } });
  } catch (err) {
    throw new ApiError(`Backend is not reachable: ${(err as Error).message}`);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new ApiError(`Backend answered ${res.status} for ${path}`);
  return (await res.json()) as T;
}

export async function getCatalog() {
  const [stores, categories, floors] = await Promise.all([
    get<StoreSummary[]>("/api/stores"),
    get<Category[]>("/api/categories"),
    get<Floor[]>("/api/floors"),
  ]);
  return { stores: stores ?? [], categories: categories ?? [], floors: floors ?? [] };
}

export async function getStore(slug: string) {
  return get<StoreDetail>(`/api/stores/${encodeURIComponent(slug)}`);
}

export async function getCategories() {
  return (await get<Category[]>("/api/categories")) ?? [];
}

export type MallInfo = {
  name: string;
  address: Translated;
  working_hours: Translated;
  phone: string;
  telegram: string;
};

export async function getMallInfo() {
  return get<MallInfo>("/api/mall"); // null until the admin fills it in
}

export async function getPromotions() {
  return (await get<Promotion[]>("/api/promotions")) ?? [];
}

export async function getFloors() {
  return (await get<Floor[]>("/api/floors")) ?? [];
}

/** "+998 71 000-02-04" -> "tel:+998710000204" */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Only a validated username is stored (backend), so the link always points to t.me. */
export function telegramHref(username: string): string {
  return `https://t.me/${encodeURIComponent(username.replace(/^@/, ""))}`;
}
