"use client";

// Outside of the building, modelled on the developer's reference image (2026-12-16) and enriched on 2026-12-16 (evening):
// stone blocks with dark frames and gold strips, shop windows that are blue-ish glass by day and glow at night, awnings
// in the shop's category colour, a sign board per block (OUR invented shop names, never the brands in the image), a
// wooden entrance tower with the mall's name, a paved plaza with a fountain, flower beds, benches and street lamps,
// a road with kerbs, parking at both ends, layered trees. Everything is made in code: no model or texture files.
// Repeated parts are instanced: a few dozen draw calls for all of it.
import { Instance, Instances } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, CanvasTexture, Color, DataTexture, LinearFilter, MeshBasicMaterial, MeshStandardMaterial, RGBAFormat, SRGBColorSpace } from "three";

import { BUILDING_D, BUILDING_W, BUILDINGS, CATEGORIES, ENTRANCE_W, FLOOR_H, FLOORS, ROW_HALF, SHOPS, signShop, type Shop } from "../../lib/demo3d/data";
import { qualitySettings, type Quality } from "../../lib/demo3d/quality";
import { rng } from "../../lib/demo3d/texture-data";
import { makeTexture, useEnv } from "./env";

type V3 = [number, number, number];
type Part = { p: V3; s: V3; c?: string; r?: V3 };

const H = FLOORS.length * FLOOR_H;
const FRONT = BUILDING_D / 2;
const BACK = -BUILDING_D / 2;
const HW = BUILDING_W / 2;

const DARK = "#2B2D33";
const GOLD = "#C9A25E";
const WOOD = "#8A5A32";
const GREENS = ["#3F6E45", "#4F7F4A", "#335C3A", "#5E8A4F"];

/** Plaza layout (metres): kept here so walkers (Life.tsx) can stay out of the fountain and the beds. */
export const PLAZA = { fountain: { x: 0, z: 14.2, r: 2.4 }, roadZ: 22, roadHalf: 4.5, frontLanes: [10.4, 11.2, 17.0] };

function tree(out: { trunks: Part[]; crowns: Part[] }, x: number, z: number, scale: number, seed: number) {
  const r = rng(seed);
  const h = 2.2 * scale;
  out.trunks.push({ p: [x, h / 2, z], s: [0.42 * scale, h, 0.42 * scale] });
  // Three overlapping blobs of different greens read as a real crown, not a ball on a stick.
  for (let i = 0; i < 3; i++) {
    const s = (2.4 + r() * 1.4) * scale;
    out.crowns.push({
      p: [x + (r() - 0.5) * 1.4 * scale, h + 0.9 * scale + i * 0.8 * scale, z + (r() - 0.5) * 1.4 * scale],
      s: [s, s * 0.9, s],
      c: GREENS[Math.floor(r() * GREENS.length)],
    });
  }
}

function facadeParts() {
  const glass: Part[] = [];
  const dark: Part[] = [];
  const gold: Part[] = [];
  const lamps: Part[] = [];
  const units: Part[] = [];
  const stone: Part[] = [];
  const awnings: Part[] = [];

  for (const b of BUILDINGS) {
    const x = b.center.x;
    for (const side of [-1, 1]) {
      // Light stone columns between the blocks with a dark frame line beside them, as in the reference image.
      stone.push({ p: [x + side * (HW - 0.5), H / 2 + 0.2, FRONT + 0.15], s: [1.0, H + 0.4, 0.5] });
      stone.push({ p: [x + side * (HW - 0.5), H / 2 + 0.2, BACK - 0.15], s: [1.0, H + 0.4, 0.5] });
      dark.push({ p: [x + side * (HW - 1.1), H / 2, FRONT + 0.12], s: [0.25, H, 0.3] });
      gold.push({ p: [x + side * (HW - 0.5), H / 2, FRONT + 0.42], s: [0.12, H - 0.6, 0.06] });
      for (const f of FLOORS) lamps.push({ p: [x + side * (HW - 0.85), (f - 1) * FLOOR_H + 2.6, BACK - 0.45], s: [0.18, 0.4, 0.12] });
    }
    for (const f of FLOORS.slice(1)) {
      dark.push({ p: [x, (f - 1) * FLOOR_H, FRONT + 0.15], s: [BUILDING_W, 0.45, 0.5] });
      dark.push({ p: [x, (f - 1) * FLOOR_H, BACK - 0.15], s: [BUILDING_W, 0.3, 0.4] });
      // A thin gold line under each floor band: catches the low sun.
      gold.push({ p: [x, (f - 1) * FLOOR_H - 0.26, FRONT + 0.42], s: [BUILDING_W - 2, 0.05, 0.05] });
    }
    // Roof: parapet cap with a cornice that sticks out a little.
    dark.push({ p: [x, H + 0.25, 0], s: [BUILDING_W + 0.3, 0.5, BUILDING_D + 0.6] });
    stone.push({ p: [x, H + 0.6, FRONT + 0.2], s: [BUILDING_W + 0.3, 0.25, 0.4] });

    // Shop window on the ground floor, sign board above it, full-width glass on the upper floors.
    glass.push({ p: [x, 1.42, FRONT + 0.06], s: [BUILDING_W - 3, 2.55, 0.1] });
    dark.push({ p: [x, 3.27, FRONT + 0.2], s: [BUILDING_W - 6, 0.95, 0.3] });
    for (const f of FLOORS.slice(1)) {
      const base = (f - 1) * FLOOR_H;
      glass.push({ p: [x, base + 2.05, FRONT + 0.06], s: [BUILDING_W - 3, 3.1, 0.1] });
    }
    // Mullions every 3 m across the glass, all floors.
    for (let i = 1; i < 7; i++) {
      const mx = x - (BUILDING_W - 3) / 2 + i * 3;
      dark.push({ p: [mx, 1.42, FRONT + 0.14], s: [0.12, 2.55, 0.08] });
      for (const f of FLOORS.slice(1)) dark.push({ p: [mx, (f - 1) * FLOOR_H + 2.05, FRONT + 0.14], s: [0.12, 3.1, 0.08] });
    }

    // Back: smaller windows, one door with a canopy per block (the "Orqa tomondan" view).
    for (const f of FLOORS) {
      const base = (f - 1) * FLOOR_H;
      const xs = f === 1 ? [-7, 7] : [-7.5, -2.5, 2.5, 7.5];
      for (const wx of xs) glass.push({ p: [x + wx, base + 2.1, BACK - 0.06], s: [3, 1.7, 0.1] });
    }
    dark.push({ p: [x, 1.25, BACK - 0.08], s: [2.2, 2.5, 0.12] });
    dark.push({ p: [x, 2.75, BACK - 0.5], s: [3, 0.15, 0.9] });

    // Rooftop units with a few pipes, back half of the roof.
    for (const ux of [-7, 0, 7]) {
      units.push({ p: [x + ux, H + 1.0, -3], s: [2.4, 1.0, 1.6] });
      units.push({ p: [x + ux + 0.6, H + 1.65, -3], s: [0.9, 0.3, 0.9] });
    }
  }

  // Awnings over the ground-floor shop windows, in each shop's category colour (front row only).
  for (const s of SHOPS.filter((v) => v.floor === 1 && v.rect.z > 0)) {
    const b = BUILDINGS.find((v) => v.id === s.building)!;
    awnings.push({ p: [b.center.x + s.rect.x, 2.62, FRONT + 0.75], s: [s.rect.w - 1.2, 0.06, 1.1], c: CATEGORIES[s.category].color, r: [0.32, 0, 0] });
  }

  // Side windows on the two end blocks (the "Chap / O'ng tomondan" views).
  for (const end of [-1, 1]) {
    for (const f of FLOORS) {
      for (const wz of [-4, 3]) glass.push({ p: [end * (ROW_HALF + 0.06), (f - 1) * FLOOR_H + 2.1, wz], s: [0.1, f === 1 ? 2.4 : 2.2, 4] });
    }
  }

  // Entrance tower between B and C: dark body, wooden slats above a glass door, a canopy over the door.
  const ew = ENTRANCE_W;
  dark.push({ p: [0, (H + 1.5) / 2, -0.5], s: [ew, H + 1.5, BUILDING_D - 1] });
  glass.push({ p: [0, 1.6, FRONT - 0.94], s: [ew - 2, 3.0, 0.1] });
  dark.push({ p: [0, 3.35, FRONT + 0.4], s: [ew + 1, 0.18, 2.6] });
  gold.push({ p: [-ew / 2 + 0.3, (H + 1.5) / 2, FRONT - 0.9], s: [0.12, H + 1.5, 0.1] });
  gold.push({ p: [ew / 2 - 0.3, (H + 1.5) / 2, FRONT - 0.9], s: [0.12, H + 1.5, 0.1] });
  const slats: Part[] = [];
  for (let i = 0; i < 9; i++) slats.push({ p: [-ew / 2 + 0.75 + i * 0.56, 8.6, FRONT - 0.85], s: [0.28, 9.6, 0.2] });

  return { glass, dark, gold, lamps, units, slats, stone, awnings };
}

function groundParts(grass: boolean) {
  const lines: Part[] = [];
  const kerbs: Part[] = [];
  const cars: Part[] = [];
  const cabins: Part[] = [];
  const wheels: Part[] = [];
  const trees = { trunks: [] as Part[], crowns: [] as Part[] };
  const pots: Part[] = [];
  const shrubs: Part[] = [];
  const poles: Part[] = [];
  const heads: Part[] = [];
  const benches: Part[] = [];
  const beds: Part[] = [];
  const soil: Part[] = [];
  const flowers: Part[] = [];
  const stoneRims: Part[] = [];
  const carColors = ["#E9E9EC", "#1D1F24", "#8B939E", "#B33A3A", "#3A4A66", "#E9E9EC", "#C9C3B6"];
  const flowerColors = ["#E86A92", "#F2C84B", "#F7F2F0", "#B05CC8", "#E8834A"];
  const r = rng(11);

  // Lane dashes and kerbs along the front road.
  for (let x = -296; x <= 296; x += 8) lines.push({ p: [x, 0.03, PLAZA.roadZ], s: [3.2, 0.02, 0.25] });
  kerbs.push({ p: [0, 0.07, PLAZA.roadZ - PLAZA.roadHalf - 0.15], s: [1600, 0.14, 0.3] });
  kerbs.push({ p: [0, 0.07, PLAZA.roadZ + PLAZA.roadHalf + 0.15], s: [1600, 0.14, 0.3] });

  // Parking at both ends: bay lines and parked cars with wheels.
  for (const side of [-1, 1]) {
    const px = side * (ROW_HALF + 14);
    for (let z = -12; z <= 12; z += 4) lines.push({ p: [px - 4, 0.03, z], s: [5, 0.02, 0.15] }, { p: [px + 4, 0.03, z], s: [5, 0.02, 0.15] });
    [-10, -6, -2, 6, 10].forEach((z, i) => {
      if ((i + (side > 0 ? 1 : 0)) % 4 === 3) return; // a few empty bays
      const cx = px + (i % 2 ? 4 : -4);
      cars.push({ p: [cx, 0.62, z], s: [4.2, 0.75, 1.8], c: carColors[(i * 3 + (side > 0 ? 2 : 0)) % carColors.length] });
      cabins.push({ p: [cx - 0.2, 1.28, z], s: [2.3, 0.6, 1.6] });
      for (const wx of [-1.35, 1.35]) for (const wz of [-0.85, 0.85]) wheels.push({ p: [cx + wx, 0.34, z + wz], s: [0.68, 0.24, 0.68], r: [Math.PI / 2, 0, 0] });
    });
    // Trees along the outer edge of the parking and at the corners.
    for (let z = -14; z <= 14; z += 7) tree(trees, side * (ROW_HALF + 24), z, 1 + r() * 0.25, 100 + z * side);
    tree(trees, side * (ROW_HALF + 6), -14, 1.15, 200 + side);
  }
  // A row of trees behind the building, a bit irregular.
  for (let x = -60; x <= 60; x += 10) tree(trees, x + (r() - 0.5) * 3, -17 - r() * 3, 0.9 + r() * 0.4, 300 + x);
  // Trees on the far side of the road.
  for (let x = -90; x <= 90; x += 15) tree(trees, x + (r() - 0.5) * 4, 31 + r() * 2, 0.9 + r() * 0.3, 400 + x);

  // Potted shrubs in front of the shop windows (low: they never hide the building).
  for (const b of BUILDINGS)
    for (const dx of [-HW + 1.2, HW - 1.2]) {
      pots.push({ p: [b.center.x + dx, 0.3, FRONT + 1.3], s: [0.7, 0.6, 0.7] });
      shrubs.push({ p: [b.center.x + dx, 1.25, FRONT + 1.3], s: [0.8, 1.4, 0.8], c: GREENS[1] });
    }

  // Street lamps along the plaza, away from the fountain.
  for (const sx of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = sx * (8 + i * 16);
      poles.push({ p: [x, 2.5, 15.6], s: [0.14, 5, 0.14] });
      heads.push({ p: [x, 5.1, 15.6], s: [0.55, 0.28, 0.55] });
    }

  // Benches facing the fountain and along the beds.
  for (const x of [-5.2, 5.2, -24, 24, -40, 40]) {
    benches.push({ p: [x, 0.45, 13.4], s: [1.8, 0.1, 0.55] }, { p: [x, 0.2, 13.4], s: [1.5, 0.4, 0.4] }, { p: [x, 0.75, 13.15], s: [1.8, 0.5, 0.08] });
  }

  // Flower beds between the lamps (skipped on the "low" tier).
  if (grass) {
    for (const x of [-48, -32, -16, 16, 32, 48]) {
      stoneRims.push({ p: [x, 0.2, 14.4], s: [6, 0.4, 1.6] });
      soil.push({ p: [x, 0.42, 14.4], s: [5.6, 0.06, 1.2] });
      for (let i = 0; i < 16; i++) {
        flowers.push({ p: [x - 2.5 + (i % 8) * 0.7 + (r() - 0.5) * 0.2, 0.6, 14.1 + Math.floor(i / 8) * 0.6], s: [0.32, 0.32, 0.32], c: flowerColors[Math.floor(r() * flowerColors.length)] });
      }
      beds.push({ p: [x, 0.62, 14.4], s: [5.4, 0.25, 1.1], c: GREENS[0] });
    }
  }
  return { lines, kerbs, cars, cabins, wheels, ...trees, pots, shrubs, poles, heads, benches, beds, soil, flowers, stoneRims };
}

type Shape = "box" | "sphere" | "cone" | "cylinder";

type NightLook = { color?: string; emissive: string; intensity: number };

function Boxes({
  parts,
  shape = "box",
  color,
  emissive,
  emissiveIntensity = 0,
  roughness = 0.8,
  metalness = 0,
  cast = true,
  receive = true,
  night,
}: {
  parts: Part[];
  shape?: Shape;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  cast?: boolean;
  receive?: boolean;
  night?: NightLook; // how the material looks at night; the scene fades to it with the env ref
}) {
  const env = useEnv();
  const mat = useRef<MeshStandardMaterial>(null);
  const cols = useMemo(
    () => ({
      dayColor: new Color(color),
      nightColor: new Color(night?.color ?? color),
      dayEmissive: new Color(emissive ?? "#000000"),
      nightEmissive: new Color(night?.emissive ?? "#000000"),
    }),
    [color, emissive, night?.color, night?.emissive],
  );
  useFrame(() => {
    if (!night || !mat.current) return;
    const k = env.current.night;
    mat.current.color.copy(cols.dayColor).lerp(cols.nightColor, k);
    mat.current.emissive.copy(cols.dayEmissive).lerp(cols.nightEmissive, k);
    mat.current.emissiveIntensity = emissiveIntensity + (night.intensity - emissiveIntensity) * k;
  });
  if (parts.length === 0) return null;
  return (
    <Instances limit={parts.length} range={parts.length} frustumCulled={false} castShadow={cast} receiveShadow={receive}>
      {/* Unit-sized shapes; each instance's scale gives its real size in metres. */}
      {shape === "box" && <boxGeometry />}
      {shape === "sphere" && <sphereGeometry args={[0.5, 14, 10]} />}
      {shape === "cone" && <coneGeometry args={[0.5, 1, 10]} />}
      {shape === "cylinder" && <cylinderGeometry args={[0.5, 0.5, 1, 14]} />}
      <meshStandardMaterial ref={mat} color={color} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} roughness={roughness} metalness={metalness} />
      {parts.map((part, i) => (
        <Instance key={i} position={part.p} scale={part.s} rotation={part.r} color={part.c} />
      ))}
    </Instances>
  );
}

/** Text drawn on a 2D canvas: no web font download, works offline and in Telegram's web view. */
function useCanvasTexture(draw: (ctx: CanvasRenderingContext2D, family: string) => void, w: number, h: number, deps: unknown[]) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) draw(ctx, getComputedStyle(document.body).fontFamily || "sans-serif");
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function drawShopSign(shop: Shop) {
  return (ctx: CanvasRenderingContext2D, family: string) => {
    ctx.fillStyle = "#15171C";
    ctx.fillRect(0, 0, 1024, 160);
    // A coloured square with the initial, in the shop's category colour (like a logo badge).
    ctx.fillStyle = CATEGORIES[shop.category].color;
    ctx.fillRect(40, 24, 112, 112);
    ctx.fillStyle = "#F7F2F0";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = `700 76px ${family}`;
    ctx.fillText(shop.name[0], 96, 84);
    ctx.textAlign = "left";
    ctx.font = `700 84px ${family}`;
    ctx.fillText(shop.name.toUpperCase(), 190, 86, 800);
  };
}

/** Sign materials glow a little by day and more at night. */
function GlowingSign({ map, position, size }: { map: CanvasTexture; position: V3; size: [number, number] }) {
  const env = useEnv();
  const mat = useRef<MeshStandardMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = 0.35 + env.current.night * 0.65;
  });
  return (
    <mesh position={position}>
      <planeGeometry args={size} />
      <meshStandardMaterial ref={mat} map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.35} toneMapped={false} />
    </mesh>
  );
}

function SignBoard({ buildingId }: { buildingId: string }) {
  const b = BUILDINGS.find((v) => v.id === buildingId)!;
  const shop = signShop(buildingId);
  const map = useCanvasTexture(drawShopSign(shop), 1024, 160, [shop]);
  return <GlowingSign map={map} position={[b.center.x, 3.27, FRONT + 0.36]} size={[BUILDING_W - 6.4, 0.85]} />;
}

/** The mall's own name on the entrance tower: the demo's invented name, gold on dark. */
function EntranceSign({ title }: { title: string }) {
  const map = useCanvasTexture(
    (ctx, family) => {
      ctx.fillStyle = "#15171C";
      ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = GOLD;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 64px ${family}`;
      ctx.fillText(title.toUpperCase(), 256, 68, 480);
    },
    512,
    128,
    [title],
  );
  return <GlowingSign map={map} position={[0, 11.2, FRONT - 0.72]} size={[ENTRANCE_W - 1, 1.25]} />;
}

/** Façade, signs and entrance: shown on the complex level only (scene.ts decorVisible). */
export function Facade({ title }: { title: string }) {
  const f = useMemo(facadeParts, []);
  return (
    <group>
      {/* Glass: cool reflective blue by day, warm and lit at night. */}
      <Boxes parts={f.glass} color="#6F95B4" roughness={0.18} metalness={0.25} emissive="#FFB560" emissiveIntensity={0.04} night={{ color: "#E8C48C", emissive: "#FFA94D", intensity: 0.95 }} cast={false} />
      <Boxes parts={f.dark} color={DARK} roughness={0.6} />
      <Boxes parts={f.stone} color="#DDD5C7" roughness={0.85} />
      <Boxes parts={f.gold} color={GOLD} emissive={GOLD} emissiveIntensity={0.15} metalness={0.5} roughness={0.35} night={{ emissive: GOLD, intensity: 0.5 }} cast={false} />
      <Boxes parts={f.lamps} color="#FFE2B0" emissive="#FFD08A" emissiveIntensity={0.2} night={{ emissive: "#FFD08A", intensity: 1.6 }} cast={false} />
      <Boxes parts={f.units} color="#9AA0A8" roughness={0.5} />
      <Boxes parts={f.slats} color={WOOD} roughness={0.7} />
      <Boxes parts={f.awnings} color="#ffffff" roughness={0.9} />
      {BUILDINGS.map((b) => (
        <SignBoard key={b.id} buildingId={b.id} />
      ))}
      <EntranceSign title={title} />
    </group>
  );
}

/** A soft round light patch on the ground under each street lamp, only visible at night (additive, no real light). */
function LightPools({ points }: { points: Part[] }) {
  const env = useEnv();
  const mat = useRef<MeshBasicMaterial>(null);
  const map = useMemo(() => {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2);
        const a = Math.max(0, 1 - d) ** 2;
        const i = (y * size + x) * 4;
        data[i] = 255;
        data[i + 1] = 200;
        data[i + 2] = 130;
        data[i + 3] = Math.round(a * 255);
      }
    const t = new DataTexture(data, size, size, RGBAFormat);
    t.magFilter = LinearFilter;
    t.minFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  useFrame(() => {
    if (mat.current) mat.current.opacity = env.current.night * 0.55;
  });
  return (
    <Instances limit={points.length} range={points.length} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial ref={mat} map={map} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      {points.map((p, i) => (
        <Instance key={i} position={[p.p[0], 0.06, p.p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[9, 9, 1]} />
      ))}
    </Instances>
  );
}

/** Round fountain in front of the entrance; the water shimmers a little. */
function Fountain() {
  const water = useRef<MeshStandardMaterial>(null);
  const { x, z, r } = PLAZA.fountain;
  useFrame(({ clock }) => {
    if (water.current) water.current.emissiveIntensity = 0.18 + Math.sin(clock.elapsedTime * 2.2) * 0.05;
  });
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r + 0.1, 0.5, 40]} />
        <meshStandardMaterial color="#CFC6B6" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.47, 0]}>
        <cylinderGeometry args={[r - 0.25, r - 0.25, 0.06, 40]} />
        <meshStandardMaterial ref={water} color="#4C8FB8" emissive="#6FB7E0" emissiveIntensity={0.2} roughness={0.08} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.4, 1.4, 16]} />
        <meshStandardMaterial color="#CFC6B6" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.75, 0]} castShadow>
        <cylinderGeometry args={[0.9, 0.5, 0.2, 24]} />
        <meshStandardMaterial color="#CFC6B6" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Ground, plaza, roads, parking, cars, trees, lamps, benches, beds, fountain: always shown, all low or away from the camera's path. */
export function Grounds({ quality }: { quality: Quality }) {
  const q = qualitySettings(quality);
  const g = useMemo(() => groundParts(q.grass), [q.grass]);
  const tex = useMemo(
    () => ({
      grass: makeTexture("grass", 200, 200),
      paving: makeTexture("paving", (ROW_HALF * 2 + 50) / 4, 32 / 4),
      road: makeTexture("asphalt", 400, 3),
      side: makeTexture("asphalt", 3, 400),
    }),
    [],
  );
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        {/* Far bigger than the view: the fog fades its edge, so the world never visibly ends. */}
        <planeGeometry args={[1600, 1600]} />
        <meshStandardMaterial map={tex.grass} color="#B7C4A6" roughness={1} />
      </mesh>
      {/* Paved plaza around the building, road in front, roads on both sides. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 4]} receiveShadow>
        <planeGeometry args={[ROW_HALF * 2 + 50, 32]} />
        <meshStandardMaterial map={tex.paving} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, PLAZA.roadZ]} receiveShadow>
        <planeGeometry args={[1600, PLAZA.roadHalf * 2]} />
        <meshStandardMaterial map={tex.road} roughness={0.95} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} rotation={[-Math.PI / 2, 0, 0]} position={[side * (ROW_HALF + 32), 0.012, 0]} receiveShadow>
          <planeGeometry args={[8, 1600]} />
          <meshStandardMaterial map={tex.side} roughness={0.95} />
        </mesh>
      ))}
      <Boxes parts={g.lines} color="#E6E6E6" roughness={0.9} cast={false} />
      <Boxes parts={g.kerbs} color="#BDB7AA" cast={false} />
      <Boxes parts={g.cars} color="#ffffff" roughness={0.3} metalness={0.35} />
      <Boxes parts={g.cabins} color="#1A1E26" roughness={0.15} metalness={0.3} />
      <Boxes parts={g.wheels} shape="cylinder" color="#16181C" roughness={0.9} cast={false} />
      <Boxes parts={g.trunks} shape="cylinder" color="#5A4030" />
      <Boxes parts={g.crowns} shape="sphere" color="#ffffff" roughness={0.95} />
      <Boxes parts={g.pots} shape="cylinder" color="#3A3D44" />
      <Boxes parts={g.shrubs} shape="cone" color="#ffffff" roughness={0.9} />
      <Boxes parts={g.poles} shape="cylinder" color="#2B2D33" metalness={0.4} roughness={0.5} />
      <Boxes parts={g.heads} color="#F3EBDD" emissive="#FFD08A" emissiveIntensity={0.1} night={{ emissive: "#FFD08A", intensity: 2.2 }} cast={false} />
      <Boxes parts={g.benches} color={WOOD} roughness={0.75} />
      <Boxes parts={g.stoneRims} color="#CFC6B6" />
      <Boxes parts={g.soil} color="#4A3A2C" cast={false} />
      <Boxes parts={g.beds} color="#ffffff" cast={false} />
      <Boxes parts={g.flowers} shape="sphere" color="#ffffff" cast={false} roughness={0.7} />
      <LightPools points={g.heads} />
      <Fountain />
    </group>
  );
}
