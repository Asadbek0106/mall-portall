// What is inside a shop and in the corridor when a floor is cut open: shelves, racks, counters, tables, goods.
// Pure data (no three.js): every piece is a unit shape with a size, so the layout is deterministic and tested
// ("nothing sticks out of its shop", "the doorway stays free"). The scene draws the pieces instanced.
import { BUILDING_D, BUILDING_W, CORRIDOR_D, type CategoryKey, type Shop } from "./data";
import { rng } from "./texture-data";

export type Shape = "box" | "cylinder" | "sphere";
type V3 = [number, number, number];

/** Centre `p` (x, z from the shop centre, y above the floor) and size `s` in metres. */
export type Piece = { shape: Shape; p: V3; s: V3; color: string; glow?: boolean };

/** Clear strip next to the corridor where nothing stands, so the shop can be entered (metres from the corridor edge). */
export const DOORWAY_DEPTH = 1.4;

const WOOD = "#A57445";
const WOOD_DARK = "#6E4B2F";
const WHITE = "#EDEAE4";
const GLASS = "#CFE4EE";
const SCREEN = "#16203A";

const GOODS: Record<CategoryKey, string[]> = {
  fashion: ["#C0556B", "#4F6FA8", "#E4C16F", "#7A5C9E", "#F2EDE4"],
  shoes: ["#E4E0D8", "#C9803F", "#2E3140", "#B5405A", "#6E8F5E"],
  beauty: ["#E7A0B8", "#F4D9C0", "#B58AC9", "#8FC7C2", "#F2EDE4"],
  electronics: [SCREEN, "#2B2F3A", "#C9CDD4", "#16203A"],
  cafe: ["#F2EDE4", "#C9803F", "#8A5A38", "#D9B48A"],
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Shelf boards on the back wall and goods standing on them. `sgn` points to the back (outer) wall. */
function wallShelves(w: number, d: number, sgn: number, category: CategoryKey, rand: () => number): Piece[] {
  const out: Piece[] = [];
  const z = sgn * (d / 2 - 0.26);
  const levels = [0.45, 1.05, 1.65];
  const n = Math.max(1, Math.floor((w - 0.8) / 0.9));
  const colors = GOODS[category];
  for (const y of levels) {
    out.push({ shape: "box", p: [0, y, z], s: [w - 0.6, 0.05, 0.42], color: WOOD });
    for (let i = 0; i < n; i++) {
      const x = -((n - 1) * 0.9) / 2 + i * 0.9;
      const color = colors[Math.floor(rand() * colors.length)];
      if (category === "beauty") out.push({ shape: "cylinder", p: [x, y + 0.025 + 0.15, z], s: [0.14, 0.3, 0.14], color });
      else if (category === "electronics") out.push({ shape: "box", p: [x, y + 0.025 + 0.2, z], s: [0.5, 0.4, 0.08], color, glow: true });
      else if (category === "cafe") out.push({ shape: "cylinder", p: [x, y + 0.025 + 0.12, z], s: [0.2, 0.24, 0.2], color });
      else out.push({ shape: "box", p: [x, y + 0.025 + 0.16, z], s: [0.5, 0.32, 0.3], color });
    }
  }
  return out;
}

/** A sales counter with a till screen, at x = `atX`, z = `z` (towards the corridor when negative before `sgn`). */
function counter(sgn: number, atX: number, z: number): Piece[] {
  return [
    { shape: "box", p: [atX, 0.5, sgn * z], s: [1.4, 1.0, 0.6], color: WOOD_DARK },
    { shape: "box", p: [atX, 1.03, sgn * z], s: [1.5, 0.06, 0.7], color: WHITE },
    { shape: "box", p: [atX - 0.3, 1.2, sgn * z], s: [0.35, 0.28, 0.05], color: SCREEN, glow: true },
  ];
}

/** The pieces inside one shop, in coordinates relative to the shop's centre. */
export function shopInterior(shop: Shop): Piece[] {
  const { w, d } = shop.rect;
  const sgn = shop.rect.z < 0 ? -1 : 1; // the back (outer) wall is on this side; the corridor is on the other
  const rand = rng(hash(shop.id));
  const out: Piece[] = wallShelves(w, d, sgn, shop.category, rand);
  const colors = GOODS[shop.category];
  const pick = () => colors[Math.floor(rand() * colors.length)];

  if (shop.category === "fashion") {
    const racks = Math.max(1, Math.floor((w - 1.5) / 2.4));
    for (let i = 0; i < racks; i++) {
      const x = racks === 1 ? -0.6 : -((racks - 1) * 2.4) / 2 + i * 2.4;
      const z = sgn * 0.5;
      out.push({ shape: "box", p: [x, 1.5, z], s: [1.6, 0.05, 0.05], color: "#9AA0A8" });
      out.push({ shape: "box", p: [x - 0.75, 0.75, z], s: [0.05, 1.5, 0.05], color: "#9AA0A8" });
      out.push({ shape: "box", p: [x + 0.75, 0.75, z], s: [0.05, 1.5, 0.05], color: "#9AA0A8" });
      for (let g = 0; g < 4; g++) out.push({ shape: "box", p: [x - 0.55 + g * 0.37, 1.0, z], s: [0.3, 0.9, 0.12], color: pick() });
    }
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.8);
      out.push({ shape: "cylinder", p: [x, 0.9, sgn * (d / 2 - 1.1)], s: [0.34, 1.0, 0.34], color: "#D8D2C6" });
      out.push({ shape: "sphere", p: [x, 1.55, sgn * (d / 2 - 1.1)], s: [0.22, 0.22, 0.22], color: "#D8D2C6" });
    }
    out.push(...counter(sgn, w / 2 - 1.0, -0.6));
  } else if (shop.category === "shoes") {
    out.push({ shape: "box", p: [0, 0.25, sgn * 0.8], s: [1.6, 0.5, 0.8], color: WOOD_DARK });
    for (let i = 0; i < 4; i++) out.push({ shape: "box", p: [-0.55 + i * 0.37, 0.58, sgn * 0.8], s: [0.3, 0.16, 0.2], color: pick() });
    out.push({ shape: "box", p: [-(w / 2 - 1.4), 0.225, sgn * -0.4], s: [1.8, 0.45, 0.5], color: "#4A5D7A" });
    out.push(...counter(sgn, w / 2 - 1.0, -0.6));
  } else if (shop.category === "beauty") {
    for (const side of [-1, 1]) out.push({ shape: "box", p: [side * Math.min(2.2, w / 2 - 1.0), 0.5, sgn * 0.5], s: [1.6, 1.0, 0.7], color: GLASS });
    out.push({ shape: "box", p: [-(w / 2 - 0.06), 1.2, sgn * 1.0], s: [0.05, 1.6, 1.2], color: "#BFD8E6" });
    if (w >= 10) out.push(...counter(sgn, 0, -0.5));
  } else if (shop.category === "electronics") {
    for (const side of [-1, 1]) {
      const x = side * Math.min(2.4, w / 2 - 1.0);
      out.push({ shape: "box", p: [x, 0.4, sgn * 0.6], s: [1.4, 0.8, 0.7], color: "#C9CDD4" });
      out.push({ shape: "box", p: [x, 1.08, sgn * 0.8], s: [0.8, 0.5, 0.05], color: SCREEN, glow: true });
    }
    out.push(...counter(sgn, w / 2 - 1.0, -0.6));
  } else {
    // cafe: bar counter with stools along the back-left, tables with chairs and pendant lamps in the middle.
    const barW = Math.min(w * 0.4, 4);
    out.push({ shape: "box", p: [-w / 2 + barW / 2 + 0.3, 0.52, sgn * 1.4], s: [barW, 1.04, 0.7], color: WOOD_DARK });
    out.push({ shape: "box", p: [-w / 2 + barW / 2 + 0.3, 1.07, sgn * 1.4], s: [barW + 0.1, 0.06, 0.8], color: WHITE });
    const tables = Math.min(3, Math.floor((w - 1) / 2.2));
    for (let i = 0; i < tables; i++) {
      const x = tables === 1 ? 0 : -((tables - 1) * 2.2) / 2 + i * 2.2 + (tables > 1 ? 0.6 : 0);
      const z = sgn * -0.1;
      out.push({ shape: "cylinder", p: [x, 0.75, z], s: [0.8, 0.06, 0.8], color: WHITE });
      out.push({ shape: "cylinder", p: [x, 0.36, z], s: [0.1, 0.72, 0.1], color: "#5A5F6A" });
      for (const side of [-1, 1]) out.push({ shape: "box", p: [x + side * 0.65, 0.225, z], s: [0.38, 0.45, 0.38], color: i % 2 ? "#C9803F" : "#4F6FA8" });
      out.push({ shape: "cylinder", p: [x, 2.3, z], s: [0.3, 0.2, 0.3], color: "#FFD8A0", glow: true });
    }
    out.push({ shape: "cylinder", p: [w / 2 - 0.5, 0.25, sgn * 2.0], s: [0.4, 0.5, 0.4], color: "#3A3D44" });
    out.push({ shape: "sphere", p: [w / 2 - 0.5, 0.85, sgn * 2.0], s: [0.6, 0.7, 0.6], color: "#3F7A4A" });
  }
  return out;
}

/** Benches and plants in the 4 m corridor, in coordinates relative to the building centre. */
export function corridorPieces(): Piece[] {
  const out: Piece[] = [];
  for (const x of [-7, 7]) {
    out.push({ shape: "box", p: [x, 0.2, 0], s: [1.4, 0.4, 0.4], color: "#5A5F6A" });
    out.push({ shape: "box", p: [x, 0.45, 0], s: [1.7, 0.1, 0.5], color: WOOD });
  }
  for (const x of [-BUILDING_W / 2 + 0.7, BUILDING_W / 2 - 0.7])
    for (const z of [-CORRIDOR_D / 2 + 0.6, CORRIDOR_D / 2 - 0.6]) {
      out.push({ shape: "cylinder", p: [x, 0.3, z], s: [0.7, 0.6, 0.7], color: "#3A3D44" });
      out.push({ shape: "sphere", p: [x, 0.95, z], s: [0.85, 0.85, 0.85], color: "#3F7A4A" });
    }
  return out;
}

/** Where the shop opens onto the corridor, relative to the building centre (x east, z south). */
export function doorPoint(shop: Shop): { x: number; z: number } {
  const sgn = shop.rect.z < 0 ? -1 : 1;
  return { x: shop.rect.x, z: shop.rect.z - sgn * (shop.rect.d / 2) };
}

export const BUILDING_HALF = { w: BUILDING_W / 2, d: BUILDING_D / 2 };
