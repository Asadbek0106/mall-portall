// What the 3D scene shows for a selection: which objects are solid, see-through, hidden or highlighted, and where
// the camera should go. Pure math (no three.js) so the "wrong shop highlighted" and "view blocked" rules are tested.
import { BUILDING_D, BUILDING_W, BUILDINGS, FLOOR_H, FLOORS, getBuilding, getShop, ROW_HALF, type Shop } from "./data";
import { levelOf, normalize, type Selection } from "./navigation";

export type Vec3 = [number, number, number];
export type Look = { visible: boolean; opacity: number; interactive: boolean };
export type ShopLook = "selected" | "normal" | "muted" | "hidden";

export const SHOP_H = 2.6;
export const SLAB_H = 0.3;

const SOLID: Look = { visible: true, opacity: 1, interactive: true };
const HIDDEN: Look = { visible: false, opacity: 0, interactive: false };

/** Bottom of a floor slab, in metres. */
export function floorBaseY(floor: number): number {
  return (floor - 1) * FLOOR_H;
}

/**
 * Outer shell (walls) of a building. On the complex and building levels every block looks like a real building
 * (stone, windows, signs): an opened building is not turned into a glass box. Once a floor is opened, all shells
 * go away and only that floor is left (a floor "cut", like a plan).
 */
export function buildingShellLook(_buildingId: string, sel: Selection): Look {
  const level = levelOf(normalize(sel));
  return level === "complex" || level === "building" ? SOLID : HIDDEN;
}

/**
 * A floor slab with its shops. Only the opened floor of the selected building is drawn; every other floor is
 * hidden (not faded), so nothing stands between the visitor and the shops. On the building level the floors stay
 * inside the walls: a tap on the façade opens the floor at that height (floorAtHeight).
 */
export function floorLook(buildingId: string, floor: number, sel: Selection): Look {
  const s = normalize(sel);
  if (levelOf(s) === "complex" || levelOf(s) === "building" || buildingId !== s.building) return HIDDEN;
  return floor === s.floor ? SOLID : HIDDEN;
}

/** Which floor a tap at height y (metres) on a building's walls points at; clamped to the floors that exist. */
export function floorAtHeight(y: number, floors: number[]): number {
  const f = Math.floor(y / FLOOR_H) + 1;
  return Math.min(Math.max(f, floors[0]), floors[floors.length - 1]);
}

/** Only the shop whose full id equals the selected id is "selected"; equal names or numbers elsewhere do not count. */
export function shopLook(shop: Pick<Shop, "id" | "building" | "floor">, sel: Selection): ShopLook {
  const s = normalize(sel);
  const floor = floorLook(shop.building, shop.floor, s);
  if (!floor.visible) return "hidden";
  if (s.shop !== undefined && shop.id === s.shop) return "selected";
  return floor.opacity < 1 ? "muted" : "normal";
}

export type Box = { min: Vec3; max: Vec3 };
export type Focus = { box: Box; elevationDeg: number };

/** Look from the front-left, like the "Chap tomondan" view of the reference image: front and west side both visible. */
export const AZIMUTH_DEG = -24;
/**
 * On a portrait phone the 102 m long row seen from the front is a thin strip. Seen from far to the left the row runs
 * into the depth of the picture instead, so it fills much more of a narrow screen.
 */
export const PORTRAIT_COMPLEX_AZIMUTH_DEG = -62;

function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box {
  return { min: [x0, y0, z0], max: [x1, y1, z1] };
}

export function boxCenter(b: Box): Vec3 {
  return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
}

export function boxCorners(b: Box): Vec3[] {
  const out: Vec3[] = [];
  for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) out.push([x, y, z]);
  return out;
}

/** Façade decoration (shop windows, sign boards, entrance tower): only on the complex level, a cutaway removes it. */
export function decorVisible(sel: Selection): boolean {
  const level = levelOf(normalize(sel));
  return level === "complex" || level === "building";
}

/** The box the camera must keep fully in view for a selection, and how steep to look down. */
export function focusOf(sel: Selection): Focus {
  const s = normalize(sel);
  const building = getBuilding(s.building);
  const top = FLOORS.length * FLOOR_H;
  if (!building) {
    // The whole row plus the label space above the roof.
    return { box: box(-ROW_HALF - 2, 0, -BUILDING_D / 2 - 2, ROW_HALF + 2, top + 3, BUILDING_D / 2 + 3), elevationDeg: 22 };
  }
  const { x, z } = building.center;
  const hw = BUILDING_W / 2;
  const hd = BUILDING_D / 2;
  if (s.shop) {
    // The shop plus 3 m around it, so the neighbours give context.
    const shop = getShop(s.shop)!;
    const base = floorBaseY(shop.floor);
    const cx = x + shop.rect.x;
    const cz = z + shop.rect.z;
    return {
      box: box(cx - shop.rect.w / 2 - 3, base, cz - shop.rect.d / 2 - 3, cx + shop.rect.w / 2 + 3, base + SLAB_H + SHOP_H + 2, cz + shop.rect.d / 2 + 3),
      elevationDeg: 55,
    };
  }
  if (s.floor !== undefined) {
    const base = floorBaseY(s.floor);
    // Steep, almost from above: an opened floor reads like a floor map with the shop names on it.
    return { box: box(x - hw, base, z - hd, x + hw, base + SLAB_H + SHOP_H + 2, z + hd + 1.5), elevationDeg: 70 };
  }
  return { box: box(x - hw, 0, z - hd, x + hw, top + 1, z + hd + 1.5), elevationDeg: 28 };
}

/** Unit vector from the target towards the camera. */
export function viewDirection(elevationDeg: number, azimuthDeg = AZIMUTH_DEG): Vec3 {
  const e = (elevationDeg * Math.PI) / 180;
  const a = (azimuthDeg * Math.PI) / 180;
  return [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function normalized(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Camera axes for a camera looking along -dir with the world's up kept up (same as three.js lookAt). */
export function cameraBasis(dir: Vec3): { right: Vec3; up: Vec3; forward: Vec3 } {
  const forward: Vec3 = [-dir[0], -dir[1], -dir[2]];
  const right = normalized(cross(forward, [0, 1, 0]));
  return { right, up: cross(right, forward), forward };
}

/**
 * Smallest distance from the box centre at which every corner of the box is inside the picture, with a margin.
 * For a corner at (x, y) across the view and z along it, the camera at distance d sees it if |x| <= (d + z)·tan(hfov/2).
 * Portrait phones have a narrow horizontal field of view, so they automatically get a longer distance.
 */
export function fitBoxDistance(b: Box, dir: Vec3, fovDeg: number, aspect: number, margin = 1.12): number {
  const tanV = Math.tan((fovDeg * Math.PI) / 360);
  const tanH = tanV * aspect;
  const c = boxCenter(b);
  const { right, up, forward } = cameraBasis(dir);
  let d = 1;
  for (const p of boxCorners(b)) {
    const q: Vec3 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    const z = dot(q, forward);
    d = Math.max(d, (Math.abs(dot(q, right)) * margin) / tanH - z, (Math.abs(dot(q, up)) * margin) / tanV - z);
  }
  return d;
}

/** Where the camera should end up: looking at the centre of the selected object's box, with the whole box in view. */
export function cameraGoal(sel: Selection, fovDeg: number, aspect: number): { position: Vec3; target: Vec3 } {
  const f = focusOf(sel);
  const portraitComplex = aspect < 1 && levelOf(normalize(sel)) === "complex";
  const dir = viewDirection(f.elevationDeg, portraitComplex ? PORTRAIT_COMPLEX_AZIMUTH_DEG : AZIMUTH_DEG);
  const d = fitBoxDistance(f.box, dir, fovDeg, aspect);
  const c = boxCenter(f.box);
  return { target: c, position: [c[0] + dir[0] * d, c[1] + dir[1] * d, c[2] + dir[2] * d] };
}

/** Axis-aligned box of a whole building, for the "nothing blocks the view" test. */
export function buildingBox(buildingId: string): { min: Vec3; max: Vec3 } {
  const b = BUILDINGS.find((x) => x.id === buildingId)!;
  return {
    min: [b.center.x - BUILDING_W / 2, 0, b.center.z - BUILDING_D / 2],
    max: [b.center.x + BUILDING_W / 2, b.floors.length * FLOOR_H, b.center.z + BUILDING_D / 2],
  };
}
