import { describe, expect, it } from "vitest";

import { BUILDING_W, BUILDINGS, CATEGORIES, ENTRANCE_W, SHOPS, shopsOn, signShop } from "./data";
import { fromSearch, levelOf, normalize, selectShop, step, toSearch, trail, up, type Selection } from "./navigation";
import {
  boxCenter,
  boxCorners,
  buildingBox,
  buildingShellLook,
  cameraBasis,
  cameraGoal,
  decorVisible,
  fitBoxDistance,
  floorAtHeight,
  floorLook,
  focusOf,
  shopLook,
  viewDirection,
  type Vec3,
} from "./scene";
import { isWithinHours, minutesInMallZone, shopStatus, toMinutes } from "./status";

describe("synthetic data", () => {
  it("has 4 buildings x 3 floors with a few shops on every floor", () => {
    expect(BUILDINGS).toHaveLength(4);
    for (const b of BUILDINGS) {
      expect(b.floors).toEqual([1, 2, 3]);
      for (const f of b.floors) expect(shopsOn(b.id, f).length).toBeGreaterThanOrEqual(3);
    }
  });

  // The 3D scene, the list and the URL all find a shop by id: one duplicate id = two shops light up.
  it("gives every shop a unique id and a unique name", () => {
    expect(new Set(SHOPS.map((s) => s.id)).size).toBe(SHOPS.length);
    expect(new Set(SHOPS.map((s) => s.name)).size).toBe(SHOPS.length);
  });

  it("keeps shops inside their building and not overlapping each other", () => {
    for (const s of SHOPS) {
      expect(Math.abs(s.rect.x) + s.rect.w / 2).toBeLessThanOrEqual(12);
      expect(Math.abs(s.rect.z) + s.rect.d / 2).toBeLessThanOrEqual(8);
      expect(s.areaM2).toBe(s.rect.w * s.rect.d);
      expect(CATEGORIES[s.category]).toBeDefined();
    }
    for (const b of BUILDINGS)
      for (const f of b.floors) {
        const list = shopsOn(b.id, f);
        for (const a of list)
          for (const c of list) {
            if (a === c) continue;
            const overlapX = Math.abs(a.rect.x - c.rect.x) < (a.rect.w + c.rect.w) / 2 - 1e-9;
            const overlapZ = Math.abs(a.rect.z - c.rect.z) < (a.rect.d + c.rect.d) / 2 - 1e-9;
            expect(overlapX && overlapZ).toBe(false);
          }
      }
  });

  // Reference image: one long building, 4 blocks in a row, the entrance between B and C.
  it("puts the 4 blocks in one row, touching, with the entrance gap between B and C", () => {
    const xs = BUILDINGS.map((b) => b.center.x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(BUILDINGS.every((b) => b.center.z === 0)).toBe(true);
    expect(xs[1] - xs[0]).toBe(BUILDING_W);
    expect(xs[2] - xs[1]).toBe(BUILDING_W + ENTRANCE_W);
    expect(xs[3] - xs[2]).toBe(BUILDING_W);
  });

  it("writes one of our own shop names on each sign board, never a real brand", () => {
    const names = BUILDINGS.map((b) => {
      const s = signShop(b.id);
      expect([s.building, s.floor]).toEqual([b.id, 1]);
      expect(s.rect.z).toBeGreaterThan(0); // front row, behind the shop windows
      return s.name;
    });
    expect(new Set(names).size).toBe(4);
    for (const n of names) expect(n).not.toMatch(/samsung|techno|eldorado|uzum/i);
  });

  it("has no rent price anywhere (the brief forbids showing it)", () => {
    expect(JSON.stringify(SHOPS)).not.toMatch(/rent|price|ijara|narx/i);
  });
});

describe("shop status", () => {
  // 07:30 UTC = 12:30 in Tashkent (UTC+5, no daylight saving).
  const noonTashkent = new Date("2026-12-16T07:30:00Z");
  const nightTashkent = new Date("2026-12-16T19:30:00Z"); // 00:30 next day in Tashkent

  it("reads the clock in Tashkent, not in the visitor's zone", () => {
    expect(minutesInMallZone(noonTashkent)).toBe(12 * 60 + 30);
    expect(minutesInMallZone(nightTashkent)).toBe(30);
  });

  it("parses times and rejects nonsense", () => {
    expect(toMinutes("09:05")).toBe(545);
    expect(toMinutes("24:00")).toBeNaN();
    expect(toMinutes("9am")).toBeNaN();
  });

  it("opens at the opening minute and closes at the closing minute", () => {
    const h = { open: "10:00", close: "22:00" };
    expect(isWithinHours(h, 599)).toBe(false);
    expect(isWithinHours(h, 600)).toBe(true);
    expect(isWithinHours(h, 1319)).toBe(true);
    expect(isWithinHours(h, 1320)).toBe(false);
  });

  it("handles hours that end after midnight", () => {
    const h = { open: "08:00", close: "01:00" };
    expect(isWithinHours(h, 30)).toBe(true); // 00:30
    expect(isWithinHours(h, 90)).toBe(false); // 01:30
    expect(isWithinHours(h, 480)).toBe(true); // 08:00
  });

  it("shows 'temporarily closed' even inside opening hours", () => {
    const hours = { open: "10:00", close: "22:00" };
    expect(shopStatus({ hours, temporarilyClosed: false }, noonTashkent)).toBe("open");
    expect(shopStatus({ hours, temporarilyClosed: true }, noonTashkent)).toBe("temporarily_closed");
    expect(shopStatus({ hours, temporarilyClosed: false }, nightTashkent)).toBe("closed_now");
  });
});

describe("navigation", () => {
  const shop = SHOPS.find((s) => s.building === "C" && s.floor === 2)!;

  it("goes complex -> building -> floor -> shop and back up", () => {
    const s = selectShop(shop.id);
    expect(levelOf(s)).toBe("shop");
    expect(levelOf(up(s))).toBe("floor");
    expect(levelOf(up(up(s)))).toBe("building");
    expect(up(up(up(s)))).toEqual({});
    expect(trail(s).map((t) => t.level)).toEqual(["complex", "building", "floor", "shop"]);
  });

  it("drops parts that do not fit together", () => {
    expect(normalize({ building: "X", floor: 1 })).toEqual({});
    expect(normalize({ building: "A", floor: 9 })).toEqual({ building: "A" });
    // A real shop id, but on another building: must not be selected under building A.
    expect(normalize({ building: "A", floor: 2, shop: shop.id })).toEqual({ building: "A", floor: 2 });
  });

  it("steps through siblings and wraps around", () => {
    expect(step({}, 1)).toEqual({ building: "A" });
    expect(step({}, -1)).toEqual({ building: "D" });
    expect(step({ building: "D" }, 1)).toEqual({ building: "A" });
    expect(step({ building: "B", floor: 1 }, -1)).toEqual({ building: "B", floor: 3 });
    const list = shopsOn("C", 2);
    const last = list[list.length - 1];
    expect(step(selectShop(last.id), 1).shop).toBe(list[0].id);
    // Next never leaves the floor: the next shop is on the same building and floor.
    for (const s of list) {
      const n = step(selectShop(s.id), 1);
      expect([n.building, n.floor]).toEqual(["C", 2]);
    }
  });

  it("round-trips through the URL and ignores bad values", () => {
    const s = selectShop(shop.id);
    expect(fromSearch(new URLSearchParams(toSearch(s)))).toEqual(s);
    expect(fromSearch(new URLSearchParams("b=A&f=abc"))).toEqual({ building: "A" });
    expect(fromSearch(new URLSearchParams("s=<script>"))).toEqual({});
    expect(toSearch({})).toBe("");
  });
});

// The acceptance test from the brief: "noto'g'ri do'kon ajratilmasligi uchun test bor".
describe("highlight: only the selected shop", () => {
  it("highlights exactly one shop for every possible shop selection", () => {
    for (const target of SHOPS) {
      const sel = selectShop(target.id);
      const selected = SHOPS.filter((s) => shopLook(s, sel) === "selected");
      expect(selected.map((s) => s.id)).toEqual([target.id]);
    }
  });

  it("does not highlight the shop with the same number on another floor or building", () => {
    const sel = selectShop("A-2-03");
    const twins = SHOPS.filter((s) => s.id.endsWith("-03") && s.id !== "A-2-03");
    expect(twins.length).toBeGreaterThan(0);
    for (const t of twins) expect(shopLook(t, sel)).not.toBe("selected");
  });

  it("highlights nothing when no shop is selected", () => {
    const sels: Selection[] = [{}, { building: "A" }, { building: "A", floor: 2 }];
    for (const sel of sels) expect(SHOPS.some((s) => shopLook(s, sel) === "selected")).toBe(false);
  });

  it("ignores a highlight request for a shop that is not on the selected floor", () => {
    const other = SHOPS.find((s) => s.building === "B" && s.floor === 3)!;
    const sel = { building: "A", floor: 1, shop: other.id };
    expect(SHOPS.some((s) => shopLook(s, sel) === "selected")).toBe(false);
  });
});

// Segment vs axis-aligned box (slab method), for "other buildings must not block the camera".
function segmentHitsBox(p: Vec3, q: Vec3, min: Vec3, max: Vec3): boolean {
  let t0 = 0;
  let t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = q[i] - p[i];
    if (Math.abs(d) < 1e-12) {
      if (p[i] < min[i] || p[i] > max[i]) return false;
      continue;
    }
    let a = (min[i] - p[i]) / d;
    let b = (max[i] - p[i]) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
    if (t0 > t1) return false;
  }
  return true;
}

describe("camera and cutaway", () => {
  const selections: Selection[] = [
    ...BUILDINGS.map((b) => ({ building: b.id })),
    ...BUILDINGS.flatMap((b) => b.floors.map((floor) => ({ building: b.id, floor }))),
    ...SHOPS.map((s) => selectShop(s.id)),
  ];

  const withComplex: Selection[] = [{}, ...selections];

  // "Tanlangan obyekt doim ko'rinsin": all 8 corners of the focus box must land inside the picture.
  it("points the camera at the selected object and keeps all of it in the picture, on any screen shape", () => {
    const fov = 45;
    const tanV = Math.tan((fov * Math.PI) / 360);
    for (const sel of withComplex) {
      const { box } = focusOf(sel);
      for (const aspect of [0.46, 0.7, 1, 1.8]) {
        const { position, target } = cameraGoal(sel, fov, aspect);
        expect(target).toEqual(boxCenter(box));
        const dir = [position[0] - target[0], position[1] - target[1], position[2] - target[2]] as Vec3;
        const len = Math.hypot(...dir);
        const { right, up, forward } = cameraBasis([dir[0] / len, dir[1] / len, dir[2] / len]);
        for (const p of boxCorners(box)) {
          const q: Vec3 = [p[0] - position[0], p[1] - position[1], p[2] - position[2]];
          const depth = q[0] * forward[0] + q[1] * forward[1] + q[2] * forward[2];
          expect(depth).toBeGreaterThan(0);
          const x = (q[0] * right[0] + q[1] * right[1] + q[2] * right[2]) / (depth * tanV * aspect);
          const y = (q[0] * up[0] + q[1] * up[1] + q[2] * up[2]) / (depth * tanV);
          expect(Math.abs(x)).toBeLessThanOrEqual(1 + 1e-9);
          expect(Math.abs(y)).toBeLessThanOrEqual(1 + 1e-9);
        }
      }
    }
  });

  it("moves further back on a narrow portrait screen so the object still fits", () => {
    const { box } = focusOf({});
    const dir = viewDirection(22);
    expect(fitBoxDistance(box, dir, 45, 0.5)).toBeGreaterThan(fitBoxDistance(box, dir, 45, 1.6));
  });

  it("hides every building that crosses the camera's line of sight once a floor is opened", () => {
    // Our own camera looks down steeply, so we also try where a user can orbit to: low (8°) from 8 directions.
    let crossings = 0;
    for (const sel of selections.filter((s) => s.floor !== undefined || s.shop !== undefined)) {
      const { box } = focusOf(sel);
      const center = boxCenter(box);
      const cameras: Vec3[] = [cameraGoal(sel, 45, 0.5).position];
      for (let az = 0; az < 360; az += 45) {
        const dir = viewDirection(8, az);
        const d = fitBoxDistance(box, dir, 45, 0.5);
        cameras.push([center[0] + dir[0] * d, center[1] + dir[1] * d, center[2] + dir[2] * d]);
      }
      for (const position of cameras)
        for (const b of BUILDINGS) {
          if (b.id === sel.building) continue;
          const bb = buildingBox(b.id);
          if (segmentHitsBox(position, center, bb.min, bb.max)) {
            crossings += 1;
            expect(buildingShellLook(b.id, sel).visible).toBe(false);
          }
        }
    }
    // Guard against a test that passes because nothing was ever in the way.
    expect(crossings).toBeGreaterThan(50);
  });

  it("from our own camera, the opened building is never behind a neighbour", () => {
    for (const b of BUILDINGS) {
      const sel = { building: b.id };
      const { box } = focusOf(sel);
      const center = boxCenter(box);
      const camera = cameraGoal(sel, 45, 0.5).position;
      for (const other of BUILDINGS) {
        if (other.id === b.id) continue;
        const bb = buildingBox(other.id);
        expect(segmentHitsBox(camera, center, bb.min, bb.max), `${other.id} blocks ${b.id}`).toBe(false);
      }
    }
  });

  it("keeps the real façade on the building level and removes it once a floor is opened", () => {
    expect(decorVisible({})).toBe(true);
    for (const b of BUILDINGS) expect(decorVisible({ building: b.id })).toBe(true);
    for (const sel of selections.filter((s) => s.floor !== undefined)) expect(decorVisible(sel)).toBe(false);
  });

  it("an opened building stays a building, not a glass box", () => {
    for (const id of ["A", "B", "C", "D"]) expect(buildingShellLook(id, { building: "B" })).toMatchObject({ visible: true, opacity: 1, interactive: true });
  });

  it("an opened floor is shown alone: no other floor, no walls, no other building", () => {
    const sel = { building: "B", floor: 2 };
    expect(floorLook("B", 2, sel)).toMatchObject({ visible: true, opacity: 1, interactive: true });
    expect(floorLook("B", 1, sel).visible).toBe(false);
    expect(floorLook("B", 3, sel).visible).toBe(false);
    for (const id of ["A", "C", "D"]) expect(floorLook(id, 2, sel).visible).toBe(false);
    for (const id of ["A", "B", "C", "D"]) expect(buildingShellLook(id, sel).visible).toBe(false);
    // The same with a shop selected on that floor.
    const shop = shopsOn("B", 2)[0];
    expect(floorLook("B", 1, selectShop(shop.id)).visible).toBe(false);
    expect(shopsOn("B", 1).every((s) => shopLook(s, selectShop(shop.id)) === "hidden")).toBe(true);
  });

  it("a tap on the walls opens the floor at that height", () => {
    expect(floorAtHeight(0.5, [1, 2, 3])).toBe(1);
    expect(floorAtHeight(4.2, [1, 2, 3])).toBe(2);
    expect(floorAtHeight(11.9, [1, 2, 3])).toBe(3);
    // The roof edge and a tap at the very bottom still give a real floor.
    expect(floorAtHeight(12, [1, 2, 3])).toBe(3);
    expect(floorAtHeight(-0.1, [1, 2, 3])).toBe(1);
  });
});

describe("building names", () => {
  // Developer, 2026-12-17: the 3D labels must show names, not the letters A-D.
  it("every building has its own invented name in both languages, never a bare letter", () => {
    for (const lang of ["uz", "ru"] as const) {
      const names = BUILDINGS.map((b) => b.name[lang]);
      expect(new Set(names).size).toBe(BUILDINGS.length);
      for (const n of names) expect(n).not.toMatch(/^[A-D]$|\b[A-D]\b/);
    }
  });
});
