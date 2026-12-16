"use client";

// The 3D scene. Imported only through next/dynamic with ssr:false from Explorer, so three.js never reaches
// other pages or the server. All "what is visible / highlighted / where is the camera" rules live in
// lib/demo3d/scene.ts (tested); this file only draws them.
import { Edges, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Vector3, type PerspectiveCamera } from "three";

import { BUILDING_D, BUILDING_W, BUILDINGS, FLOOR_H, shopsOn, type Building, type Shop } from "../../lib/demo3d/data";
import { levelOf, normalize, selectShop, type Selection } from "../../lib/demo3d/navigation";
import {
  buildingShellLook,
  cameraGoal,
  decorVisible,
  floorBaseY,
  floorLook,
  SHOP_H,
  shopLook,
  SLAB_H,
  type Look,
  type Vec3,
} from "../../lib/demo3d/scene";
import { Facade, Grounds } from "./Exterior";
import { fill } from "../../lib/i18n";
import { tr, type Locale } from "../../lib/locale";
import type { T3 } from "./ShopParts";

const BG = "#1A212F";
const ACCENT = "#BC7D6B";
const TEXT = "#F7F2F0";
const SHOP = "#56647F";
const SLAB = "#2E3950";
const FOV = 45;

type Props = {
  selection: Selection;
  onSelect: (s: Selection) => void;
  onSlow: () => void;
  onError: () => void;
  resetKey: number;
  lang: Locale;
  t: T3;
};

// Objects that must not catch taps (glass, faded floors) get an empty raycast, so taps reach what is behind them.
const noRaycast = () => null;

/** A tap, not the end of a drag: R3F gives the pointer travel in pixels. */
function tap(e: ThreeEvent<MouseEvent>, action: () => void) {
  e.stopPropagation();
  if (e.delta > 6) return;
  action();
}

function hoverable(enabled: boolean) {
  if (!enabled) return {};
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      document.body.style.cursor = "";
    },
  };
}

function material(look: Look, color: string, extra: Record<string, unknown> = {}) {
  const glass = look.opacity < 1;
  return <meshStandardMaterial color={color} transparent={glass} opacity={look.opacity} depthWrite={!glass} {...extra} />;
}

/** Moves the camera smoothly to the goal for the selection. Dragging by the user cancels the move. */
function CameraRig({ selection, resetKey }: { selection: Selection; resetKey: number }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as unknown as {
    target: Vector3;
    update(): void;
    addEventListener(type: string, fn: () => void): void;
    removeEventListener(type: string, fn: () => void): void;
  } | null;
  const goal = useRef<{ position: Vector3; target: Vector3 } | null>(null);
  const moving = useRef(false);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const g = cameraGoal(selection, FOV, size.width / Math.max(1, size.height));
    goal.current = { position: new Vector3(...g.position), target: new Vector3(...g.target) };
    moving.current = true;
  }, [selection, resetKey, size.width, size.height]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      moving.current = false;
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);

  useFrame((_, delta) => {
    const g = goal.current;
    if (!moving.current || !g || !controls) return;
    // Frame-rate independent easing: the same ~0.8 s glide at 30 and at 120 fps; no jump after a pause.
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * (reduced.current ? 12 : 4.5));
    camera.position.lerp(g.position, k);
    controls.target.lerp(g.target, k);
    controls.update();
    // OrbitControls' own damping keeps nudging a few cm, so "arrived" means within 1% of the viewing distance.
    const close = 0.01 * g.position.distanceTo(g.target);
    if (camera.position.distanceTo(g.position) < close && controls.target.distanceTo(g.target) < close) moving.current = false;
  });
  return null;
}

type LabelSpec = { key: string; position: Vec3; text: string; strong?: boolean };

/** Names shown over the scene for the current level (few at a time, so they never cover each other much). */
function labelsFor(sel: Selection, lang: Locale, t: T3): LabelSpec[] {
  const level = levelOf(sel);
  const b = BUILDINGS.find((x) => x.id === sel.building);
  if (level === "complex" || !b) {
    return BUILDINGS.map((x) => ({
      key: x.id,
      position: [x.center.x, x.floors.length * FLOOR_H + 2.5, x.center.z],
      text: tr(x.name, lang),
      strong: true,
    }));
  }
  if (level === "building") {
    return b.floors.map((f) => ({
      key: `${b.id}-${f}`,
      // Front edge, centre: the camera looks from the south, so this side is always in view.
      position: [b.center.x, floorBaseY(f) + 1.6, b.center.z + BUILDING_D / 2 + 1],
      text: fill(t.floorN, { n: f }),
    }));
  }
  return shopsOn(b.id, sel.floor!)
    .filter((s) => level === "floor" || s.id === sel.shop)
    .map((s) => ({
      key: s.id,
      position: [b.center.x + s.rect.x, floorBaseY(s.floor) + SLAB_H + SHOP_H + 1.2, b.center.z + s.rect.z],
      text: s.name,
      strong: s.id === sel.shop,
    }));
}

/**
 * Moves the HTML labels (rendered outside the canvas) to their 3D points every frame by writing the CSS transform
 * directly: no React re-render per frame, and no extra React root per label.
 */
function LabelProjector({ labels, elements }: { labels: LabelSpec[]; elements: RefObject<Map<string, HTMLSpanElement>> }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const v = useRef(new Vector3());
  useFrame(() => {
    for (const l of labels) {
      const el = elements.current.get(l.key);
      if (!el) continue;
      v.current.set(...l.position).project(camera);
      const behind = v.current.z > 1;
      el.style.visibility = behind ? "hidden" : "visible";
      const x = ((v.current.x + 1) / 2) * size.width;
      const y = ((1 - v.current.y) / 2) * size.height;
      el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  });
  return null;
}

function ShopBox({ shop, building, sel, onSelect }: { shop: Shop; building: Building; sel: Selection; onSelect: Props["onSelect"] }) {
  const look = shopLook(shop, sel);
  if (look === "hidden") return null;
  const interactive = look !== "muted";
  const selected = look === "selected";
  const y = floorBaseY(shop.floor) + SLAB_H + SHOP_H / 2;
  const opacity = look === "muted" ? 0.25 : 1;
  return (
    <mesh
      position={[building.center.x + shop.rect.x, y, building.center.z + shop.rect.z]}
      raycast={interactive ? undefined : noRaycast}
      // Progressive disclosure: on the building level a tap opens the floor first, on the floor level the shop.
      onClick={
        interactive
          ? (e) => tap(e, () => onSelect(levelOf(sel) === "building" ? { building: shop.building, floor: shop.floor } : selectShop(shop.id)))
          : undefined
      }
      {...hoverable(interactive)}
      userData={{ shopId: shop.id }}
    >
      <boxGeometry args={[shop.rect.w - 0.5, SHOP_H, shop.rect.d - 0.5]} />
      {/* Each shop has its own material: changing one colour can never repaint another shop. */}
      {material({ visible: true, opacity, interactive }, selected ? ACCENT : SHOP, selected ? { emissive: ACCENT, emissiveIntensity: 0.45 } : {})}
      {selected && <Edges color={TEXT} />}
    </mesh>
  );
}

function FloorView({ building, floor, sel, onSelect }: { building: Building; floor: number; sel: Selection; onSelect: Props["onSelect"] }) {
  const look = floorLook(building.id, floor, sel);
  if (!look.visible) return null;
  const base = floorBaseY(floor);
  const shops = shopsOn(building.id, floor);
  return (
    <group>
      <mesh
        position={[building.center.x, base + SLAB_H / 2, building.center.z]}
        raycast={look.interactive ? undefined : noRaycast}
        onClick={look.interactive ? (e) => tap(e, () => onSelect({ building: building.id, floor })) : undefined}
        {...hoverable(look.interactive)}
      >
        <boxGeometry args={[BUILDING_W, SLAB_H, BUILDING_D]} />
        {material(look, SLAB)}
        {look.opacity === 1 && <Edges color="#46536E" />}
      </mesh>
      {shops.map((s) => (
        <ShopBox key={s.id} shop={s} building={building} sel={sel} onSelect={onSelect} />
      ))}
    </group>
  );
}

function BuildingView({ building, sel, onSelect }: { building: Building; sel: Selection; onSelect: Props["onSelect"] }) {
  const look = buildingShellLook(building.id, sel);
  const h = building.floors.length * FLOOR_H;
  const level = levelOf(sel);
  return (
    <group>
      <mesh
        position={[building.center.x, h / 2, building.center.z]}
        raycast={look.interactive ? undefined : noRaycast}
        onClick={look.interactive ? (e) => tap(e, () => onSelect({ building: building.id })) : undefined}
        {...hoverable(look.interactive)}
      >
        <boxGeometry args={[BUILDING_W, h, BUILDING_D]} />
        {/* Outside: light stone like the reference image. Inside a block: pale glass (cutaway). */}
        {material(
          look,
          level === "complex" ? "#D3CABB" : building.id === sel.building ? "#9FB2D6" : "#4A5670",
          level === "complex" ? { roughness: 0.85 } : {},
        )}
        {level !== "complex" && <Edges color="#7F92B5" transparent opacity={look.opacity < 0.1 ? 0.25 : 0.7} />}
      </mesh>
      {building.floors.map((f) => (
        <FloorView key={f} building={building} floor={f} sel={sel} onSelect={onSelect} />
      ))}
    </group>
  );
}

export default function Scene({ selection, onSelect, onSlow, onError, resetKey, lang, t }: Props) {
  const sel = normalize(selection);
  const [dpr, setDpr] = useState(1.5);
  const declines = useRef(0);
  const start = cameraGoal(sel, FOV, 0.6);
  const labels = useMemo(() => labelsFor(sel, lang, t), [sel, lang, t]);
  const labelEls = useRef(new Map<string, HTMLSpanElement>());

  useEffect(() => {
    setDpr(Math.min(window.devicePixelRatio || 1, 1.75));
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <div className="d3-canvas">
      <Canvas
        dpr={dpr}
        camera={{ fov: FOV, near: 0.5, far: 800, position: start.position }}
        gl={{ antialias: true, powerPreference: "default" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            console.warn("[3d] WebGL context lost: switching to the list view");
            onError();
          });
        }}
      >
        {/* First slow phase: lower the resolution. Still slow after that: switch to the list. */}
        <PerformanceMonitor
          bounds={() => [28, 55]}
          flipflops={3}
          onDecline={() => {
            declines.current += 1;
            if (declines.current === 1) setDpr(1);
            else onSlow();
          }}
          onFallback={onSlow}
        />
        <color attach="background" args={[BG]} />
        {/* Dusk light: cool sky, warm low sun from the front-left, lit shop windows do the rest. */}
        <hemisphereLight args={["#B4C6E6", "#3A3F4A", 1.7]} />
        <directionalLight position={[-60, 45, 70]} intensity={2.6} color="#FFE6C8" />
        <directionalLight position={[50, 30, -60]} intensity={0.6} color="#9DB3D9" />
        <Grounds />
        {decorVisible(sel) && <Facade />}
        {BUILDINGS.map((b) => (
          <BuildingView key={b.id} building={b} sel={sel} onSelect={onSelect} />
        ))}
        <OrbitControls
          makeDefault
          target={start.target}
          enableDamping
          maxPolarAngle={Math.PI / 2.15}
          minDistance={6}
          maxDistance={320}
        />
        <CameraRig selection={sel} resetKey={resetKey} />
        <LabelProjector labels={labels} elements={labelEls} />
      </Canvas>
      <div className="d3-labels" aria-hidden="true">
        {labels.map((l) => (
          <span
            key={l.key}
            className={l.strong ? "d3-label d3-label--strong" : "d3-label"}
            style={{ visibility: "hidden" }}
            ref={(el) => {
              if (el) labelEls.current.set(l.key, el);
              else labelEls.current.delete(l.key);
            }}
          >
            {l.text}
          </span>
        ))}
      </div>
    </div>
  );
}
