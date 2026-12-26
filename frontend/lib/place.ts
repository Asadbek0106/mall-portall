// Where a store is: block (bino) + floor. Client-safe helpers shared by the store list, the store page and the map.
import { tr, type Locale, type Translated } from "./locale";

export type BuildingRef = { code: string; name: Translated };
type HasBuilding = { building: BuildingRef | null };

/** The blocks that have floors, in the order the API gives the floors (block order, then floor number). */
export function buildingsOf(floors: HasBuilding[]): BuildingRef[] {
  const seen = new Map<string, BuildingRef>();
  for (const f of floors) if (f.building && !seen.has(f.building.code)) seen.set(f.building.code, f.building);
  return [...seen.values()];
}

/** "Chinor · 2-qavat"; only the parts that are known. */
export function placeLabel(
  store: { building: string | null; floor: number | null },
  buildings: BuildingRef[],
  lang: Locale,
  floorWord: string,
): string {
  const b = buildings.find((x) => x.code === store.building);
  return [b ? tr(b.name, lang) : "", store.floor ? floorWord.replace("{n}", String(store.floor)) : ""]
    .filter(Boolean)
    .join(" · ");
}

/** Link to the 2D map with the store marked: /uz/map?building=B&floor=2&store=lola-beauty */
export function mapHref(lang: Locale, store: { slug: string; building: string | null; floor: number | null }): string {
  const sp = new URLSearchParams();
  if (store.building) sp.set("building", store.building);
  if (store.floor) sp.set("floor", String(store.floor));
  sp.set("store", store.slug);
  return `/${lang}/map?${sp.toString()}`;
}

/**
 * Counts for "About us": blocks, floors of the mall (levels, not floor plans: 4 blocks x 3 floors is "3 floors"),
 * stores. `blocks` is null when there is one block or none, so the page does not say "1 block".
 */
export function mallStats(floors: (HasBuilding & { number: number })[], storeCount: number) {
  const blocks = buildingsOf(floors).length;
  return { blocks: blocks > 1 ? blocks : null, floors: new Set(floors.map((f) => f.number)).size, stores: storeCount };
}
