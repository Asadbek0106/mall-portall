// Synthetic demo data for the 3D shop picker: 4 buildings x 3 floors, a few invented shops per floor.
// Nothing here comes from the backend on purpose: it is a concept demo, not the real mall (see docs/decisions.md).
// Pure module: no React, no three.js, so tests and the list fallback can use it without loading 3D code.
import type { Translated } from "../locale";

export type CategoryKey = "fashion" | "shoes" | "beauty" | "electronics" | "cafe";

export type Category = { key: CategoryKey; name: Translated; color: string };

/** Opening hours as "HH:MM" in Tashkent time. close < open means the shop closes after midnight. */
export type Hours = { open: string; close: string };

/** Box on the floor plan, in metres, relative to the building centre (x to the east, z to the south). */
export type Rect = { x: number; z: number; w: number; d: number };

export type Shop = {
  id: string; // globally unique: "A-2-03". The "03" part repeats on every floor, so never compare it alone.
  building: string;
  floor: number;
  name: string;
  category: CategoryKey;
  areaM2: number;
  hours: Hours;
  temporarilyClosed: boolean;
  phone: string;
  telegram: string;
  rect: Rect;
};

export type Building = { id: string; name: Translated; center: { x: number; z: number }; floors: number[] };

// Building geometry (metres). A floor is two rows of shops with a corridor between them.
export const BUILDING_W = 24;
export const BUILDING_D = 16;
export const FLOOR_H = 4;
export const ROW_D = 6;
export const CORRIDOR_D = BUILDING_D - 2 * ROW_D; // 4 m
export const FLOORS = [1, 2, 3];

export const CATEGORIES: Record<CategoryKey, Category> = {
  fashion: { key: "fashion", name: { uz: "Kiyim", ru: "Одежда" }, color: "#8E6C9E" },
  shoes: { key: "shoes", name: { uz: "Poyabzal", ru: "Обувь" }, color: "#5E8C7A" },
  beauty: { key: "beauty", name: { uz: "Kosmetika", ru: "Косметика" }, color: "#B0647A" },
  electronics: { key: "electronics", name: { uz: "Elektronika", ru: "Электроника" }, color: "#4F78A8" },
  cafe: { key: "cafe", name: { uz: "Kafe", ru: "Кафе" }, color: "#A8834F" },
};
const CATEGORY_ORDER: CategoryKey[] = ["fashion", "shoes", "beauty", "electronics", "cafe"];
const BRAND_WORD: Record<CategoryKey, string> = {
  fashion: "Moda",
  shoes: "Qadam",
  beauty: "Beauty",
  electronics: "Tech",
  cafe: "Kafe",
};
const NAME_PREFIX = ["Bahor", "Lola", "Oqtosh", "Samo", "Ipak", "Zamon", "Durdona", "Sharq", "Yulduz", "Marvarid", "Kamalak", "Zilol"];

// Layout follows the developer's reference image (2026-12-16): one long 3-storey building made of 4 blocks in a row,
// shop windows on the front (south, +z), the main entrance between B and C, parking at both ends.
export const ENTRANCE_W = 6;
// Block names are invented for the demo (developer, 2026-12-17: "binolar nomini demo uchun o'ylab topishing mumkin");
// the 3D labels and lists show these names instead of the letters A-D. The ids stay A-D (URLs, tests).
export const BUILDINGS: Building[] = [
  { id: "A", name: { uz: "Navroʻz", ru: "Навруз" }, center: { x: -(ENTRANCE_W / 2 + BUILDING_W * 1.5), z: 0 }, floors: FLOORS },
  { id: "B", name: { uz: "Chinor", ru: "Чинор" }, center: { x: -(ENTRANCE_W / 2 + BUILDING_W / 2), z: 0 }, floors: FLOORS },
  { id: "C", name: { uz: "Zarafshon", ru: "Зарафшан" }, center: { x: ENTRANCE_W / 2 + BUILDING_W / 2, z: 0 }, floors: FLOORS },
  { id: "D", name: { uz: "Gulshan", ru: "Гулшан" }, center: { x: ENTRANCE_W / 2 + BUILDING_W * 1.5, z: 0 }, floors: FLOORS },
];
/** Half of the whole row's length (east-west), in metres. */
export const ROW_HALF = ENTRANCE_W / 2 + BUILDING_W * 2;

// Shop widths (m) along the north and south rows; each row adds up to BUILDING_W.
const ROW_PATTERNS: [number[], number[]][] = [
  [[8, 8, 8], [12, 12]],
  [[6, 10, 8], [10, 14]],
  [[12, 12], [6, 6, 12]],
  [[10, 14], [8, 8, 8]],
];

const HOURS_BY_CATEGORY: Record<CategoryKey, Hours> = {
  fashion: { open: "10:00", close: "22:00" },
  shoes: { open: "10:00", close: "21:00" },
  beauty: { open: "09:00", close: "21:00" },
  electronics: { open: "10:00", close: "20:00" },
  cafe: { open: "08:00", close: "01:00" }, // after midnight on purpose: tests the overnight case
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function buildShops(): Shop[] {
  const shops: Shop[] = [];
  let g = 0; // global counter: (g % 12, (floor(g/12) + g) % 5) is unique for g < 60, so names never repeat
  BUILDINGS.forEach((b, bi) => {
    for (const floor of b.floors) {
      const [north, south] = ROW_PATTERNS[(bi + floor) % ROW_PATTERNS.length];
      let n = 0;
      const rows: [number[], number][] = [
        [north, -BUILDING_D / 2 + ROW_D / 2],
        [south, BUILDING_D / 2 - ROW_D / 2],
      ];
      for (const [widths, zc] of rows) {
        let x = -BUILDING_W / 2;
        for (const w of widths) {
          n += 1;
          const category = CATEGORY_ORDER[(Math.floor(g / 12) + g) % 5];
          shops.push({
            id: `${b.id}-${floor}-${pad2(n)}`,
            building: b.id,
            floor,
            name: `${NAME_PREFIX[g % 12]} ${BRAND_WORD[category]}`,
            category,
            areaM2: w * ROW_D,
            hours: HOURS_BY_CATEGORY[category],
            temporarilyClosed: g % 9 === 4,
            phone: `+998 71 000-${pad2(bi * 10 + floor)}-${pad2(n)}`,
            telegram: `asadbek_demo_${b.id.toLowerCase()}${floor}${pad2(n)}`,
            rect: { x: x + w / 2, z: zc, w, d: ROW_D },
          });
          x += w;
          g += 1;
        }
      }
    }
  });
  return shops;
}

export const SHOPS: Shop[] = buildShops();

export function getBuilding(id: string | undefined): Building | undefined {
  return BUILDINGS.find((b) => b.id === id);
}

export function getShop(id: string | undefined): Shop | undefined {
  return SHOPS.find((s) => s.id === id);
}

export function shopsOn(building: string, floor: number): Shop[] {
  return SHOPS.filter((s) => s.building === building && s.floor === floor);
}

export function shopsIn(building: string): Shop[] {
  return SHOPS.filter((s) => s.building === building);
}

/**
 * The shop whose name is on the block's sign board over the shop windows (like the brand signs in the reference image):
 * the largest front-row shop on the ground floor, the first one on a tie. Always one of our invented shops, never a real brand.
 */
export function signShop(building: string): Shop {
  const ground = shopsOn(building, 1).filter((s) => s.rect.z > 0); // front row: behind the shop windows
  return ground.reduce((best, s) => (s.areaM2 > best.areaM2 ? s : best), ground[0]);
}
