// Server-side only: API_URL is a private variable (no NEXT_PUBLIC_ prefix), the browser never calls Django.
import type { Translated } from "./locale";
import type { BuildingRef } from "./place";

export type Category = { slug: string; name: Translated };
export type Zone = { code: string; store: string | null };
export type Floor = {
  building: BuildingRef | null;
  number: number;
  name: Translated;
  svg_file: string;
  plan_url: string; // plan uploaded in the staff panel ("/media/plans/..."), "" = use svg_file
  zones: Zone[];
};
export type StoreSummary = {
  slug: string;
  name: string;
  categories: string[];
  building: string | null; // block code, e.g. "B"
  floor: number | null;
  zone: string | null;
  product_types: Translated;
  working_hours: Translated;
  phone: string;
  telegram: string;
  photo_url: string; // first uploaded photo, else the old address, "" = none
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
export type StoreDetail = StoreSummary & { description: Translated; photos: string[]; promotions: Promotion[] };

// Pages are rebuilt at most once a minute (ISR), and at once when the admin saves (app/api/revalidate).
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

/**
 * True when the slug is in the published store list. The list is the same cached request as the stores page (at most
 * one backend call a minute, and renewed at once when the admin saves), so a made-up address costs the backend
 * nothing (independent review 2026-12-23, A2). Throws ApiError when the list cannot be read: the page then shows the
 * error notice, never a 404 for a store that may exist.
 */
export async function isListedStore(slug: string): Promise<boolean> {
  const stores = await get<StoreSummary[]>("/api/stores");
  if (!stores) throw new ApiError("The store list is missing");
  return stores.some((s) => s.slug === slug);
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
  about: Translated;
  video_url: string;
  privacy: Translated; // filled only from the mall's own text (OPEN_QUESTIONS #51); empty = no page
};

export type HomeBanner = { id: number; title: Translated; image_url: string; link_url: string };

export async function getBanners() {
  return (await get<HomeBanner[]>("/api/banners")) ?? []; // only the ones showing now
}

export async function getMallInfo() {
  return get<MallInfo>("/api/mall"); // null until the admin fills it in
}

export async function getPromotions() {
  return (await get<Promotion[]>("/api/promotions")) ?? [];
}

export async function getFloors() {
  return (await get<Floor[]>("/api/floors")) ?? [];
}

// Link helpers live in contact.ts so client components can use them without importing this server module.
export { telegramHref, telHref } from "./contact";
