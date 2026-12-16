"use client";

// Outside of the building, modelled on the developer's reference image (2026-12-16): stone blocks with dark frames
// and gold strips, lit shop windows, a sign board per block, a wooden entrance tower between B and C, rooftop units,
// a plaza and road in front, parking with cars at both ends, trees. The signs carry OUR invented shop names
// (signShop), never the brands in the image. Repeated parts are instanced: about 15 draw calls for all of it.
import { Instance, Instances } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

import { BUILDING_D, BUILDING_W, BUILDINGS, CATEGORIES, ENTRANCE_W, FLOOR_H, FLOORS, ROW_HALF, signShop, type Shop } from "../../lib/demo3d/data";

type V3 = [number, number, number];
type Part = { p: V3; s: V3; c?: string };

const H = FLOORS.length * FLOOR_H;
const FRONT = BUILDING_D / 2;
const BACK = -BUILDING_D / 2;
const HW = BUILDING_W / 2;

const DARK = "#2B2D33";
const GOLD = "#C9A25E";
const WOOD = "#8A5A32";
const GREEN = "#36603F";

function facadeParts() {
  const glass: Part[] = [];
  const dark: Part[] = [];
  const gold: Part[] = [];
  const lamps: Part[] = [];
  const units: Part[] = [];
  const stone: Part[] = [];

  for (const b of BUILDINGS) {
    const x = b.center.x;
    // Front: dark corner pilasters, gold strips, floor bands, roof cap.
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
    }
    dark.push({ p: [x, H + 0.25, 0], s: [BUILDING_W + 0.3, 0.5, BUILDING_D + 0.6] });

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

    // Rooftop units, back half of the roof.
    for (const ux of [-7, 0, 7]) units.push({ p: [x + ux, H + 1.0, -3], s: [2.4, 1.0, 1.6] });
  }

  // Side windows on the two end blocks (the "Chap / O'ng tomondan" views).
  for (const end of [-1, 1]) {
    for (const f of FLOORS) {
      for (const wz of [-4, 3]) glass.push({ p: [end * (ROW_HALF + 0.06), (f - 1) * FLOOR_H + 2.1, wz], s: [0.1, f === 1 ? 2.4 : 2.2, 4] });
    }
  }

  // Entrance tower between B and C: dark body, wooden slats above a glass door.
  const ew = ENTRANCE_W;
  dark.push({ p: [0, (H + 1.5) / 2, -0.5], s: [ew, H + 1.5, BUILDING_D - 1] });
  glass.push({ p: [0, 1.6, FRONT - 0.94], s: [ew - 2, 3.0, 0.1] });
  gold.push({ p: [-ew / 2 + 0.3, (H + 1.5) / 2, FRONT - 0.9], s: [0.12, H + 1.5, 0.1] });
  gold.push({ p: [ew / 2 - 0.3, (H + 1.5) / 2, FRONT - 0.9], s: [0.12, H + 1.5, 0.1] });
  const slats: Part[] = [];
  for (let i = 0; i < 9; i++) slats.push({ p: [-ew / 2 + 0.75 + i * 0.56, 8.6, FRONT - 0.85], s: [0.28, 9.6, 0.2] });

  return { glass, dark, gold, lamps, units, slats, stone };
}

function groundParts() {
  const lines: Part[] = [];
  const cars: Part[] = [];
  const cabins: Part[] = [];
  const trunks: Part[] = [];
  const crowns: Part[] = [];
  const pots: Part[] = [];
  const shrubs: Part[] = [];
  const carColors = ["#E9E9EC", "#1D1F24", "#8B939E", "#E9E9EC", "#3A4A66"];

  // Lane dashes on the front road.
  for (let x = -96; x <= 96; x += 8) lines.push({ p: [x, 0.03, 22], s: [3.2, 0.02, 0.25] });
  // Parking at both ends: bay lines and parked cars.
  for (const side of [-1, 1]) {
    const px = side * (ROW_HALF + 14);
    for (let z = -12; z <= 12; z += 4) lines.push({ p: [px - 4, 0.03, z], s: [5, 0.02, 0.15] }, { p: [px + 4, 0.03, z], s: [5, 0.02, 0.15] });
    [-10, -2, 6].forEach((z, i) => {
      const cx = px + (i % 2 ? 4 : -4);
      cars.push({ p: [cx, 0.55, z], s: [4.2, 0.8, 1.8], c: carColors[(i + (side > 0 ? 2 : 0)) % carColors.length] });
      cabins.push({ p: [cx - 0.2, 1.25, z], s: [2.2, 0.62, 1.6] });
    });
    // Trees along the outer edge of the parking.
    for (let z = -14; z <= 14; z += 7) {
      trunks.push({ p: [side * (ROW_HALF + 24), 1.1, z], s: [0.45, 2.2, 0.45] });
      crowns.push({ p: [side * (ROW_HALF + 24), 3.6, z], s: [3.6, 3.4, 3.6] });
    }
  }
  // A row of trees behind the building.
  for (let x = -48; x <= 48; x += 12) {
    trunks.push({ p: [x, 1.1, -16], s: [0.45, 2.2, 0.45] });
    crowns.push({ p: [x, 3.6, -16], s: [3.6, 3.4, 3.6] });
  }
  // Potted shrubs in front of the shop windows (low: they never hide the building).
  for (const b of BUILDINGS)
    for (const dx of [-HW + 1.2, -4, 4, HW - 1.2]) {
      pots.push({ p: [b.center.x + dx, 0.3, FRONT + 1.3], s: [0.7, 0.6, 0.7] });
      shrubs.push({ p: [b.center.x + dx, 1.25, FRONT + 1.3], s: [0.8, 1.4, 0.8] });
    }
  return { lines, cars, cabins, trunks, crowns, pots, shrubs };
}

type Shape = "box" | "sphere" | "cone" | "cylinder";

function Boxes({ parts, shape = "box", color, emissive, emissiveIntensity = 0, roughness = 0.8, metalness = 0 }: {
  parts: Part[];
  shape?: Shape;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <Instances limit={parts.length} range={parts.length} frustumCulled={false}>
      {/* Unit-sized shapes; each instance's scale gives its real size in metres. */}
      {shape === "box" && <boxGeometry />}
      {shape === "sphere" && <sphereGeometry args={[0.5, 12, 10]} />}
      {shape === "cone" && <coneGeometry args={[0.5, 1, 10]} />}
      {shape === "cylinder" && <cylinderGeometry args={[0.5, 0.5, 1, 10]} />}
      <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} roughness={roughness} metalness={metalness} />
      {parts.map((part, i) => (
        <Instance key={i} position={part.p} scale={part.s} color={part.c} />
      ))}
    </Instances>
  );
}

/** Sign board text drawn on a 2D canvas: no web font download, works offline and in Telegram's web view. */
function useSignTexture(shop: Shop) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const family = getComputedStyle(document.body).fontFamily || "sans-serif";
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
    }
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [shop]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function SignBoard({ buildingId }: { buildingId: string }) {
  const b = BUILDINGS.find((v) => v.id === buildingId)!;
  const shop = signShop(buildingId);
  const map = useSignTexture(shop);
  return (
    <mesh position={[b.center.x, 3.27, FRONT + 0.36]}>
      <planeGeometry args={[BUILDING_W - 6.4, 0.85]} />
      <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.55} toneMapped={false} />
    </mesh>
  );
}

/** Façade, signs and entrance: shown on the complex level only (scene.ts decorVisible). */
export function Facade() {
  const f = useMemo(facadeParts, []);
  return (
    <group>
      <Boxes parts={f.glass} color="#E8C48C" emissive="#FFA94D" emissiveIntensity={0.6} roughness={0.25} />
      <Boxes parts={f.dark} color={DARK} roughness={0.6} />
      <Boxes parts={f.stone} color="#DDD5C7" roughness={0.85} />
      <Boxes parts={f.gold} color={GOLD} emissive={GOLD} emissiveIntensity={0.35} metalness={0.4} roughness={0.4} />
      <Boxes parts={f.lamps} color="#FFE2B0" emissive="#FFD08A" emissiveIntensity={1.2} />
      <Boxes parts={f.units} color="#9AA0A8" roughness={0.5} />
      <Boxes parts={f.slats} color={WOOD} roughness={0.7} />
      {BUILDINGS.map((b) => (
        <SignBoard key={b.id} buildingId={b.id} />
      ))}
    </group>
  );
}

/** Ground, plaza, roads, parking, cars and trees: always shown, all of it low or away from the camera's path. */
export function Grounds() {
  const g = useMemo(groundParts, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[240, 140]} />
        <meshStandardMaterial color="#1F2633" />
      </mesh>
      {/* Paved plaza around the building, road in front, roads on both sides. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 4]}>
        <planeGeometry args={[ROW_HALF * 2 + 50, 32]} />
        <meshStandardMaterial color="#6B6F77" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 22]}>
        <planeGeometry args={[220, 9]} />
        <meshStandardMaterial color="#262A31" />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} rotation={[-Math.PI / 2, 0, 0]} position={[side * (ROW_HALF + 32), 0.01, 0]}>
          <planeGeometry args={[8, 120]} />
          <meshStandardMaterial color="#262A31" />
        </mesh>
      ))}
      <Boxes parts={g.lines} color="#D9D9D9" roughness={0.9} />
      <Boxes parts={g.cars} color="#ffffff" roughness={0.35} metalness={0.3} />
      <Boxes parts={g.cabins} color="#1A1E26" roughness={0.2} />
      <Boxes parts={g.trunks} shape="cylinder" color="#5A4030" />
      <Boxes parts={g.crowns} shape="sphere" color={GREEN} roughness={0.9} />
      <Boxes parts={g.pots} shape="cylinder" color="#3A3D44" />
      <Boxes parts={g.shrubs} shape="cone" color="#3F7A4A" roughness={0.9} />
    </group>
  );
}
