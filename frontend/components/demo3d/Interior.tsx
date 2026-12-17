"use client";

// Inside the selected floor (cutaway): tiled shop floors, furniture and goods per category, corridor benches and
// plants, and a coloured strip at every shop door that shows its status. The layout itself comes from
// lib/demo3d/interior.ts (tested); this file only draws it, instanced per shape.
import { Instance, Instances } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { Color } from "three";

import { BUILDING_W, CATEGORIES, CORRIDOR_D, shopsOn, type Building, type Shop } from "../../lib/demo3d/data";
import { corridorPieces, doorPoint, shopInterior, type Piece, type Shape } from "../../lib/demo3d/interior";
import { floorBaseY, SLAB_H } from "../../lib/demo3d/scene";
import { shopStatus, type ShopStatus } from "../../lib/demo3d/status";
import { makeTexture } from "./env";

/** Status colours of the door strips. Colour is not the only signal: the labels and the legend carry icon and text. */
export const STATUS_COLOR: Record<ShopStatus, string> = {
  open: "#3FB67A",
  closed_now: "#E0A93B",
  temporarily_closed: "#D9534F",
};

type Placed = Piece & { at: [number, number, number] };

function PieceGroup({ pieces, shape, glow }: { pieces: Placed[]; shape: Shape; glow?: string }) {
  if (pieces.length === 0) return null;
  return (
    <Instances limit={pieces.length} range={pieces.length} frustumCulled={false} castShadow={!glow} receiveShadow>
      {shape === "box" && <boxGeometry />}
      {shape === "cylinder" && <cylinderGeometry args={[0.5, 0.5, 1, 14]} />}
      {shape === "sphere" && <sphereGeometry args={[0.5, 12, 10]} />}
      <meshStandardMaterial color={glow ? glow : "#ffffff"} emissive={glow ?? "#000000"} emissiveIntensity={glow ? 0.9 : 0} roughness={0.7} toneMapped={!glow} />
      {pieces.map((p, i) => (
        <Instance key={i} position={[p.at[0] + p.p[0], p.p[1], p.at[2] + p.p[2]]} scale={p.s} color={glow ? undefined : p.color} />
      ))}
    </Instances>
  );
}

function ShopFloor({ shop }: { shop: Shop }) {
  const map = useMemo(() => makeTexture("tile", (shop.rect.w - 0.5) / 4, (shop.rect.d - 0.5) / 4), [shop]);
  useEffect(() => () => map.dispose(), [map]);
  // A light tint of the category colour, so the floor itself hints at what the shop sells.
  const tint = useMemo(() => new Color(CATEGORIES[shop.category].color).lerp(new Color("#ffffff"), 0.7), [shop]);
  return (
    <mesh position={[shop.rect.x, 0.012, shop.rect.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[shop.rect.w - 0.5, shop.rect.d - 0.5]} />
      <meshStandardMaterial map={map} color={tint} roughness={0.6} />
    </mesh>
  );
}

function CorridorFloor() {
  const map = useMemo(() => makeTexture("paving", BUILDING_W / 3, CORRIDOR_D / 3), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[BUILDING_W, CORRIDOR_D]} />
      <meshStandardMaterial map={map} color="#EDE6DA" roughness={0.7} />
    </mesh>
  );
}

export default function Interior({ building, floor, now }: { building: Building; floor: number; now: Date | null }) {
  const shops = useMemo(() => shopsOn(building.id, floor), [building.id, floor]);
  const groups = useMemo(() => {
    const placed: Placed[] = [];
    for (const s of shops) for (const p of shopInterior(s)) placed.push({ ...p, at: [s.rect.x, 0, s.rect.z] });
    for (const p of corridorPieces()) placed.push({ ...p, at: [0, 0, 0] });
    const out = new Map<string, { shape: Shape; glow?: string; pieces: Placed[] }>();
    for (const p of placed) {
      const key = p.glow ? `${p.shape}|glow|${p.color}` : `${p.shape}`;
      if (!out.has(key)) out.set(key, { shape: p.shape, glow: p.glow ? p.color : undefined, pieces: [] });
      out.get(key)!.pieces.push(p);
    }
    return [...out.entries()];
  }, [shops]);

  return (
    <group position={[building.center.x, floorBaseY(floor) + SLAB_H, building.center.z]}>
      {shops.map((s) => (
        <ShopFloor key={s.id} shop={s} />
      ))}
      <CorridorFloor />
      {groups.map(([key, g]) => (
        <PieceGroup key={key} pieces={g.pieces} shape={g.shape} glow={g.glow} />
      ))}
      {now &&
        shops.map((s) => {
          const door = doorPoint(s);
          const sgn = s.rect.z < 0 ? -1 : 1;
          const color = STATUS_COLOR[shopStatus(s, now)];
          return (
            <mesh key={s.id} position={[door.x, 0.03, door.z - sgn * 0.3]}>
              <boxGeometry args={[Math.min(2.4, s.rect.w - 1), 0.04, 0.4]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
            </mesh>
          );
        })}
    </group>
  );
}
