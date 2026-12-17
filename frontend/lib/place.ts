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
