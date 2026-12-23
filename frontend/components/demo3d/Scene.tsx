"use client";

// The 3D scene. Imported only through next/dynamic with ssr:false from Explorer, so three.js never reaches
// other pages or the server. All "what is visible / highlighted / where is the camera" rules live in
// lib/demo3d/scene.ts (tested); this file only draws them.
import { Edges, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Vector3, type PerspectiveCamera, type Texture } from "three";

import { BUILDING_D, BUILDING_W, BUILDINGS, CATEGORIES, FLOOR_H, shopsOn, type Building, type Shop } from "../../lib/demo3d/data";
import type { TimeOfDay } from "../../lib/demo3d/daynight";
import { initialQuality, lowerQuality, qualitySettings, type Quality } from "../../lib/demo3d/quality";
import { shopStatus, type ShopStatus } from "../../lib/demo3d/status";
import Atmosphere from "./Atmosphere";
import { EnvContext, makeTexture, type Env } from "./env";
import Interior from "./Interior";
import Life from "./Life";
import { levelOf, normalize, selectShop, type Selection } from "../../lib/demo3d/navigation";
import {
  buildingShellLook,
  cameraGoal,
  decorVisible,
  floorAtHeight,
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
import { StatusIcon, type T3 } from "./ShopParts";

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
  timeOfDay: TimeOfDay;
  now: Date | null;
  title: string;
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
  // `key`: a solid and a see-through version are two materials. three.js compiles "opaque" into the shader, so
  // flipping `transparent` on a live material is ignored until it is rebuilt (docs/lessons.md, 2026-12-16).
  return (
    <meshStandardMaterial
      key={glass ? "glass" : "solid"}
      color={color}
      transparent={glass}
      opacity={look.opacity}
      depthWrite={!glass}
      {...extra}
    />
  );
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

type LabelSpec = {
  key: string;
  position: Vec3;
  text: string;
  /** Second, smaller line: the shop's category on an opened floor. */
  sub?: string;
  strong?: boolean;
  status?: ShopStatus;
  /** Where a tap on the label goes (the same place as a tap on the object under it). */
  target: Selection;
};

/**
 * Names shown over the scene for the current level. An opened floor reads like a floor map: every shop shows its
 * name and category, also while one shop is selected (the neighbours give context; the selected one is bold).
 */
function labelsFor(sel: Selection, lang: Locale, t: T3, now: Date | null): LabelSpec[] {
  const level = levelOf(sel);
  const b = BUILDINGS.find((x) => x.id === sel.building);
  if (level === "complex" || !b) {
    return BUILDINGS.map((x) => ({
      key: x.id,
      position: [x.center.x, x.floors.length * FLOOR_H + 2.5, x.center.z],
      text: tr(x.name, lang),
      strong: true,
      target: { building: x.id },
    }));
  }
  if (level === "building") {
    return b.floors.map((f) => ({
      key: `${b.id}-${f}`,
      // Front edge, centre: the camera looks from the south, so this side is always in view.
      position: [b.center.x, floorBaseY(f) + 1.6, b.center.z + BUILDING_D / 2 + 1],
      text: fill(t.floorN, { n: f }),
      target: { building: b.id, floor: f },
    }));
  }
  return shopsOn(b.id, sel.floor!).map((s) => ({
    key: s.id,
    position: [b.center.x + s.rect.x, floorBaseY(s.floor) + SLAB_H + SHOP_H + 1.2, b.center.z + s.rect.z],
    text: s.name,
    sub: tr(CATEGORIES[s.category].name, lang),
    strong: s.id === sel.shop,
    status: now ? shopStatus(s, now) : undefined,
    target: selectShop(s.id),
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
  const level = levelOf(sel);
  // Inside an opened floor the shops are see-through rooms, so the furniture (Interior.tsx) shows; the selected one
  // stays clearly coloured. On the building level they are solid blocks.
  const inside = level === "floor" || level === "shop";
  const opacity = look === "muted" ? 0.25 : inside ? (selected ? 0.45 : 0.16) : 1;
  const y = floorBaseY(shop.floor) + SLAB_H + SHOP_H / 2;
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
      castShadow={opacity === 1}
      receiveShadow={opacity === 1}
    >
      <boxGeometry args={[shop.rect.w - 0.5, SHOP_H, shop.rect.d - 0.5]} />
      {/* Each shop has its own material: changing one colour can never repaint another shop. */}
      {material({ visible: true, opacity, interactive }, selected ? ACCENT : SHOP, selected ? { emissive: ACCENT, emissiveIntensity: 0.5 } : {})}
      {(selected || inside) && <Edges color={selected ? TEXT : "#8FA0C2"} />}
    </mesh>
  );
}

function FloorView({ building, floor, sel, onSelect, now }: { building: Building; floor: number; sel: Selection; onSelect: Props["onSelect"]; now: Date | null }) {
  const look = floorLook(building.id, floor, sel);
  if (!look.visible) return null;
  const base = floorBaseY(floor);
  const shops = shopsOn(building.id, floor);
  const level = levelOf(sel);
  const opened = (level === "floor" || level === "shop") && floor === sel.floor;
  return (
    <group>
      <mesh
        position={[building.center.x, base + SLAB_H / 2, building.center.z]}
        raycast={look.interactive ? undefined : noRaycast}
        onClick={look.interactive ? (e) => tap(e, () => onSelect({ building: building.id, floor })) : undefined}
        {...hoverable(look.interactive)}
        castShadow={look.opacity === 1}
        receiveShadow
      >
        <boxGeometry args={[BUILDING_W, SLAB_H, BUILDING_D]} />
        {material(look, SLAB)}
        {look.opacity === 1 && <Edges color="#46536E" />}
      </mesh>
      {opened && <Interior building={building} floor={floor} now={now} />}
      {shops.map((s) => (
        <ShopBox key={s.id} shop={s} building={building} sel={sel} onSelect={onSelect} />
      ))}
    </group>
  );
}

function BuildingView({ building, sel, onSelect, now, shellMap }: { building: Building; sel: Selection; onSelect: Props["onSelect"]; now: Date | null; shellMap: Texture }) {
  const look = buildingShellLook(building.id, sel);
  const h = building.floors.length * FLOOR_H;
  const opened = levelOf(sel) === "building" && building.id === sel.building;
  return (
    <group>
      {/* Complex and building level: the block as a real building (stone walls; windows and signs come from the
          Facade). Once a floor is opened the walls disappear and only that floor stays (see floorLook). */}
      {look.visible && (
        <mesh
          position={[building.center.x, h / 2, building.center.z]}
          onClick={(e) =>
            tap(e, () =>
              // On the opened building, a tap on the walls opens the floor at that height (like the floor picker).
              onSelect(opened ? { building: building.id, floor: floorAtHeight(e.point.y, building.floors) } : { building: building.id }),
            )
          }
          {...hoverable(true)}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[BUILDING_W, h, BUILDING_D]} />
          <meshStandardMaterial color="#E6DED0" roughness={0.85} map={shellMap} />
          {/* The opened block gets a thin accent outline, so it is clear which of the four touching blocks it is. */}
          {opened && <Edges color={ACCENT} />}
        </mesh>
      )}
      {building.floors.map((f) => (
        <FloorView key={f} building={building} floor={f} sel={sel} onSelect={onSelect} now={now} />
      ))}
    </group>
  );
}

/**
 * Compiles every shader in the background before the first frame. Without this the first render waits for the graphics
 * driver shader by shader and the whole page freezes meanwhile.
 */
function Warmup({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let alive = true;
    const done = () => {
      if (alive) onReady();
    };
    gl.compileAsync(scene, camera).then(done, done);
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, onReady]);
  return null;
}

/** Turns the compass needle so "N" always points north (-z) on screen, whatever way the visitor orbits. */
function CompassUpdater({ needle }: { needle: RefObject<HTMLSpanElement | null> }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3 } | null;
  const last = useRef(NaN);
  useFrame(() => {
    if (!needle.current) return;
    const tx = controls?.target.x ?? 0;
    const tz = controls?.target.z ?? 0;
    const deg = Math.round((Math.atan2(camera.position.x - tx, camera.position.z - tz) * 180) / Math.PI);
    if (deg === last.current) return;
    last.current = deg;
    needle.current.style.transform = `rotate(${deg}deg)`;
  });
  return null;
}

function readHints() {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    width: window.innerWidth,
  };
}

export default function Scene({ selection, onSelect, onSlow, onError, resetKey, lang, t, timeOfDay, now, title }: Props) {
  const sel = normalize(selection);
  // Decided once in the browser; the PerformanceMonitor only ever steps it down.
  const [quality, setQuality] = useState<Quality>(() => (typeof window === "undefined" ? "medium" : initialQuality(readHints())));
  const [shadowsAtStart, setShadowsAtStart] = useState(() => qualitySettings(quality).shadows);
  // After a lost WebGL context the scene gets one more try at the lowest tier (new canvas); a second loss shows the list.
  const [attempt, setAttempt] = useState(0);
  const [dpr, setDpr] = useState(1);
  const [ready, setReady] = useState(false); // shaders compiled
  const [onScreen, setOnScreen] = useState(true);
  const running = ready && onScreen;
  const box = useRef<HTMLDivElement>(null);
  const markReady = useCallback(() => setReady(true), []);
  const q = qualitySettings(quality);
  const start = cameraGoal(sel, FOV, 0.6);
  const labels = useMemo(() => labelsFor(sel, lang, t, now), [sel, lang, t, now]);
  const labelEls = useRef(new Map<string, HTMLSpanElement>());
  const env = useRef<Env>({ night: timeOfDay === "night" ? 1 : 0 });
  const needle = useRef<HTMLSpanElement>(null);
  const shellMap = useMemo(() => makeTexture("stone", 3, 2), []);

  useEffect(() => () => shellMap.dispose(), [shellMap]);

  // Scrolled away (reading the shop list): stop drawing, so the list scrolls smoothly and the battery lasts.
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    setDpr(Math.min(window.devicePixelRatio || 1, q.maxDpr));
  }, [q.maxDpr]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  return (
    // data-quality: which tier is running (handy when testing on a real phone; not shown to visitors).
    <div className="d3-canvas" data-quality={quality} data-running={running} ref={box}>
      <Canvas
        key={attempt}
        dpr={dpr}
        frameloop={running ? "always" : "never"}
        // Shadows are switched on once; a lower tier turns the sun's shadow off instead (no shader rebuild mid-way).
        shadows={shadowsAtStart ? "percentage" : false}
        camera={{ fov: FOV, near: 0.5, far: 900, position: start.position }}
        gl={{ antialias: true, powerPreference: "default" }}
        onCreated={({ gl, scene }) => {
          // Development only: lets a developer inspect the scene from the browser console.
          if (process.env.NODE_ENV !== "production") (window as unknown as { __d3?: unknown }).__d3 = { gl, scene };
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            // R3F forces a context loss itself when the canvas unmounts (e.g. after switching to the list): not an error.
            if (!gl.domElement.isConnected) return;
            if (attempt === 0 && quality !== "low") {
              console.warn("[3d] WebGL context lost: retrying at the lowest quality");
              setQuality("low");
              setShadowsAtStart(false);
              setAttempt(1);
            } else {
              console.warn("[3d] WebGL context lost again: switching to the list view");
              onError();
            }
          });
        }}
      >
        {/* Slow: one quality tier down (fewer shadows, people and cars). Still slow at the lowest tier: the list.
            No `flipflops`/`onFallback`: drei counts every judgement, good ones too, so a fast 60 fps device used to
            hit the fallback after ~12 s and lose the 3D (docs/lessons.md, 2026-12-16). */}
        {running && ( // unmounted while paused: the pause must not be counted as a slow frame
          <PerformanceMonitor
            bounds={() => [28, 55]}
            onDecline={() => {
              const next = lowerQuality(quality);
              if (next) setQuality(next);
              else onSlow();
            }}
          />
        )}
        <Warmup onReady={markReady} />
        <EnvContext.Provider value={env}>
          <Atmosphere mode={timeOfDay} quality={quality} envRef={env} />
          <Grounds quality={quality} />
          {decorVisible(sel) && <Facade title={title} />}
          <Life walkers={q.walkers} cars={q.cars} />
          {BUILDINGS.map((b) => (
            <BuildingView key={b.id} building={b} sel={sel} onSelect={onSelect} now={now} shellMap={shellMap} />
          ))}
        </EnvContext.Provider>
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
        <CompassUpdater needle={needle} />
      </Canvas>
      <div className="d3-labels" aria-hidden="true">
        {labels.map((l) => (
          <span
            key={l.key}
            className={[l.strong ? "d3-label d3-label--strong" : "d3-label", l.status ? `d3-label--${l.status}` : "", l.sub ? "d3-label--card" : ""].join(" ")}
            style={{ visibility: "hidden" }}
            // A tap on a name opens it, like a tap on the object under it. Not focusable: the same choices are buttons
            // in the lists under the scene (this layer is aria-hidden).
            onClick={() => onSelect(l.target)}
            ref={(el) => {
              if (el) labelEls.current.set(l.key, el);
              else labelEls.current.delete(l.key);
            }}
          >
            <span className="d3-label-name">
              {l.status && <StatusIcon status={l.status} />}
              {l.text}
            </span>
            {l.sub && <span className="d3-label-sub">{l.sub}</span>}
          </span>
        ))}
      </div>
      <div className="d3-compass" role="img" aria-label={t.compass}>
        <span ref={needle} className="d3-compass-needle" aria-hidden="true">
          <span className="d3-compass-n">N</span>
          <span className="d3-compass-arrow" />
        </span>
      </div>
    </div>
  );
}
