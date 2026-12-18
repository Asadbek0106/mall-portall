/**
 * DEMO data for the design system page only. Copied from the backend's invented demo data (seed_demo,
 * GET /api/stores on 2026-12-18): these are not real shops. Real pages read the admin API (Stage 12–13).
 */
import type { StoreStatus } from "./status";

export type DemoStore = { slug: string; name: string; building: string; floor: number; zone: string; phone: string; status: StoreStatus };

// All published in seed_demo; the hidden status is shown only on the badge row of the page.
export const DEMO_STORES: DemoStore[] = [
  { slug: "bahor-beauty", name: "Bahor Beauty", building: "D", floor: 1, zone: "D-1-04", phone: "+998 71 000-31-04", status: "published" },
  { slug: "bahor-kafe", name: "Bahor Kafe", building: "C", floor: 2, zone: "C-2-02", phone: "+998 71 000-22-02", status: "published" },
  { slug: "bahor-moda", name: "Bahor Moda", building: "A", floor: 1, zone: "A-1-01", phone: "+998 71 000-01-01", status: "published" },
  { slug: "bahor-qadam", name: "Bahor Qadam", building: "B", floor: 2, zone: "B-2-05", phone: "+998 71 000-12-05", status: "published" },
  { slug: "bahor-tech", name: "Bahor Tech", building: "A", floor: 3, zone: "A-3-03", phone: "+998 71 000-03-03", status: "published" },
  { slug: "durdona-beauty", name: "Durdona Beauty", building: "C", floor: 1, zone: "C-1-01", phone: "+998 71 000-21-01", status: "published" },
  { slug: "durdona-kafe", name: "Durdona Kafe", building: "B", floor: 1, zone: "B-1-04", phone: "+998 71 000-11-04", status: "published" },
  { slug: "durdona-moda", name: "Durdona Moda", building: "C", floor: 3, zone: "C-3-03", phone: "+998 71 000-23-03", status: "published" },
];

// Categories from GET /api/categories (seed_demo).
export const DEMO_CATEGORIES = [{ slug: "kiyim", name: { uz: "Kiyim", ru: "Одежда" } }, { slug: "poyabzal", name: { uz: "Poyabzal", ru: "Обувь" } }, { slug: "kosmetika", name: { uz: "Kosmetika", ru: "Косметика" } }, { slug: "elektronika", name: { uz: "Elektronika", ru: "Электроника" } }, { slug: "kafe", name: { uz: "Kafe", ru: "Кафе" } }];
