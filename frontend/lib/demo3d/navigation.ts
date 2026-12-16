// Progressive disclosure state: complex -> building -> floor -> shop. Pure functions, shared by 3D and list modes,
// so both modes always agree on what is selected and what "Back", "Previous" and "Next" do.
import { BUILDINGS, getBuilding, getShop, shopsOn } from "./data";

export type Selection = { building?: string; floor?: number; shop?: string };
export type Level = "complex" | "building" | "floor" | "shop";

export const HOME: Selection = {};

export function levelOf(sel: Selection): Level {
  if (sel.shop) return "shop";
  if (sel.floor !== undefined) return "floor";
  if (sel.building) return "building";
  return "complex";
}

/** Drops anything that does not exist or does not fit together (a shop on another floor, floor 9, building X). */
export function normalize(sel: Selection): Selection {
  const building = getBuilding(sel.building);
  if (!building) return HOME;
  if (sel.floor === undefined || !building.floors.includes(sel.floor)) return { building: building.id };
  const shop = getShop(sel.shop);
  if (!shop || shop.building !== building.id || shop.floor !== sel.floor) return { building: building.id, floor: sel.floor };
  return { building: building.id, floor: sel.floor, shop: shop.id };
}

/** Selecting a shop by id also selects its building and floor. */
export function selectShop(id: string): Selection {
  const shop = getShop(id);
  return shop ? { building: shop.building, floor: shop.floor, shop: shop.id } : HOME;
}

/** One level up ("Orqaga"). */
export function up(sel: Selection): Selection {
  switch (levelOf(sel)) {
    case "shop":
      return { building: sel.building, floor: sel.floor };
    case "floor":
      return { building: sel.building };
    default:
      return HOME;
  }
}

function cycle<T>(items: T[], index: number, dir: 1 | -1): T {
  return items[(index + dir + items.length) % items.length];
}

/**
 * "Oldingi" / "Keyingi": the previous or next item on the current level, wrapping around.
 * On the complex level nothing is selected yet, so Next opens the first building and Previous the last one.
 */
export function step(sel: Selection, dir: 1 | -1): Selection {
  const s = normalize(sel);
  switch (levelOf(s)) {
    case "complex":
      return { building: (dir === 1 ? BUILDINGS[0] : BUILDINGS[BUILDINGS.length - 1]).id };
    case "building": {
      const i = BUILDINGS.findIndex((b) => b.id === s.building);
      return { building: cycle(BUILDINGS, i, dir).id };
    }
    case "floor": {
      const floors = getBuilding(s.building)!.floors;
      return { building: s.building, floor: cycle(floors, floors.indexOf(s.floor!), dir) };
    }
    case "shop": {
      const shops = shopsOn(s.building!, s.floor!);
      const i = shops.findIndex((x) => x.id === s.shop);
      return selectShop(cycle(shops, i, dir).id);
    }
  }
}

/** Breadcrumb trail; the last item is the current place. */
export function trail(sel: Selection): { level: Level; sel: Selection }[] {
  const s = normalize(sel);
  const out: { level: Level; sel: Selection }[] = [{ level: "complex", sel: HOME }];
  if (s.building) out.push({ level: "building", sel: { building: s.building } });
  if (s.floor !== undefined) out.push({ level: "floor", sel: { building: s.building, floor: s.floor } });
  if (s.shop) out.push({ level: "shop", sel: s });
  return out;
}

/** URL state: ?b=A&f=2&s=A-2-03, so a link (or Telegram share) opens the same place. */
export function toSearch(sel: Selection): string {
  const s = normalize(sel);
  const p = new URLSearchParams();
  if (s.building) p.set("b", s.building);
  if (s.floor !== undefined) p.set("f", String(s.floor));
  if (s.shop) p.set("s", s.shop);
  const q = p.toString();
  return q ? `?${q}` : "";
}

export function fromSearch(params: { get(name: string): string | null }): Selection {
  const shop = params.get("s");
  if (shop && getShop(shop)) return selectShop(shop);
  const f = params.get("f");
  return normalize({ building: params.get("b") ?? undefined, floor: f ? Number(f) : undefined });
}
