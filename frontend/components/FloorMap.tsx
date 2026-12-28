"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { Zone } from "../lib/api";
import { fill, type Dictionary } from "../lib/i18n";
import { tr, type Locale, type Translated } from "../lib/locale";
import { buildingsOf, type BuildingRef } from "../lib/place";
import {
  centerOn,
  panBy,
  parseViewBox,
  toViewBox,
  unitsForPixels,
  wrapLabel,
  zoomAt,
  type View,
} from "../lib/mapView";
import Icon from "./Icon";

export type MapFloor = { building: BuildingRef; number: number; name: Translated; svg: string; zones: Zone[] };
type MapStore = { slug: string; name: string; building: string | null; floor: number | null; zone: string | null };

type Props = { lang: Locale; t: Dictionary["map"]; floors: MapFloor[]; stores: MapStore[] };

const SVG_NS = "http://www.w3.org/2000/svg";
const DECOR_KINDS = ["lift", "escalator", "entrance"] as const;
type DecorKind = (typeof DECOR_KINDS)[number];
/** What the panel over the plan explains after a lift, escalator or entrance was pressed. */
type Info = { kind: DecorKind; from: number } | null;

function decorKind(el: Element | null): DecorKind | null {
  const icon = el?.closest?.(".decor-icon");
  return icon ? (DECOR_KINDS.find((k) => icon.classList.contains(k)) ?? null) : null;
}
const PIN_PIXELS = 40;
const DRAG_THRESHOLD = 6;

export default function FloorMap({ lang, t, floors, stores }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const storeBySlug = useMemo(() => new Map(stores.map((s) => [s.slug, s])), [stores]);
  const selectedSlug = params.get("store") ?? "";
  const selected = storeBySlug.get(selectedSlug) ?? null;

  // The open block and floor: ?building=&floor=, else the selected shop's, else the first ones.
  const buildings = useMemo(() => buildingsOf(floors), [floors]);
  const buildingCode = params.get("building") || selected?.building || buildings[0]?.code;
  const building = buildings.find((b) => b.code === buildingCode) ?? buildings[0];
  const buildingFloors = floors.filter((f) => f.building.code === building?.code);
  const requestedFloor =
    Number(params.get("floor")) || (selected?.building === building?.code ? selected?.floor : null) || buildingFloors[0]?.number;
  const floor = buildingFloors.find((f) => f.number === requestedFloor) ?? buildingFloors[0];
  const floorKey = floor ? `${floor.building.code}-${floor.number}` : "";

  const holderRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<View | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [focusZone, setFocusZone] = useState<string | null>(null);
  const [info, setInfo] = useState<Info>(null);
  const [expanded, setExpanded] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  function setQuery(next: { building?: string; floor?: number; store?: string }) {
    const sp = new URLSearchParams(params.toString());
    if (next.building !== undefined) sp.set("building", next.building);
    if (next.floor !== undefined) sp.set("floor", String(next.floor));
    if (next.store !== undefined) {
      if (next.store) sp.set("store", next.store);
      else sp.delete("store");
    }
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  }

  // Lift: choose any floor. Escalator: one floor up (down from the top floor). Entrance: explain where it is.
  function pressDecor(kind: DecorKind) {
    if (!floor) return;
    if (kind === "escalator") {
      const numbers = buildingFloors.map((f) => f.number);
      const i = numbers.indexOf(floor.number);
      const to = numbers[i + 1] ?? numbers[i - 1];
      if (to !== undefined) setQuery({ floor: to });
    }
    setInfo({ kind, from: floor.number });
  }

  // Full screen: the real Fullscreen API where it exists, a fixed full-window layer everywhere (iPhone has no API for a div).
  async function toggleExpanded() {
    const next = !expanded;
    setExpanded(next);
    try {
      if (next && document.fullscreenEnabled && mainRef.current) await mainRef.current.requestFullscreen();
      if (!next && document.fullscreenElement) await document.exitFullscreen();
    } catch {
      // Blocked by the browser: the CSS layer still works.
    }
  }

  useEffect(() => {
    function onChange() {
      if (!document.fullscreenElement) setExpanded(false);
    }
    function onEsc(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") setExpanded(false);
    }
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  // The plan keeps its proportions; give it the room when the size changes.
  useEffect(() => {
    setView((v) => (v ? { ...v } : v));
  }, [expanded]);

  // A choice made in the list below the map (phones) must be visible: bring the map back on screen.
  function pickFromList(slug: string) {
    setQuery({ building: floor!.building.code, floor: floor!.number, store: slug });
    const holder = holderRef.current;
    if (!holder) return;
    const r = holder.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      holder.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
    }
  }

  function selectZone(code: string) {
    const zone = floor?.zones.find((z) => z.code === code);
    if (!zone) return;
    setFocusZone(code);
    setQuery({ building: floor.building.code, floor: floor.number, store: zone.store ?? "" });
  }

  // A new floor starts with the whole plan visible.
  useEffect(() => {
    const svg = holderRef.current?.querySelector("svg");
    const base = parseViewBox(svg?.getAttribute("viewBox") ?? null);
    baseRef.current = base;
    setView(base);
  }, [floorKey]);

  // Draw the state onto the plan: zone colours, shop names, keyboard access and the red pin.
  useEffect(() => {
    const holder = holderRef.current;
    const svg = holder?.querySelector("svg");
    if (!holder || !svg || !floor || !view) return;
    svg.setAttribute("viewBox", toViewBox(view));
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", tr(floor.name, lang));
    svg.querySelectorAll(".map-overlay").forEach((el) => el.remove());
    const decorLabel: Record<DecorKind, string> = { lift: t.liftAction, escalator: t.escalatorAction, entrance: t.legendEntrance };
    svg.querySelectorAll<SVGGElement>(".decor-icon").forEach((icon) => {
      const kind = decorKind(icon);
      if (!kind) return;
      icon.removeAttribute("aria-hidden");
      icon.setAttribute("role", "button");
      icon.setAttribute("tabindex", "0");
      icon.setAttribute("aria-label", decorLabel[kind]);
    });

    const overlay = document.createElementNS(SVG_NS, "g");
    overlay.setAttribute("class", "map-overlay");
    overlay.setAttribute("aria-hidden", "true");
    const fontSize = Math.max(11, unitsForPixels(12, view, holder.clientWidth));

    for (const zone of floor.zones) {
      const el = svg.querySelector<SVGGraphicsElement>(`[id="${CSS.escape(zone.code)}"]`);
      if (!el) continue;
      const store = zone.store ? storeBySlug.get(zone.store) : undefined;
      const isSelected = Boolean(store && store.slug === selectedSlug);
      el.dataset.state = isSelected ? "selected" : store ? "occupied" : "empty";
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", store ? store.name : t.emptyZone);
      el.setAttribute("aria-pressed", String(isSelected));

      const box = el.getBBox();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      if (store) {
        const lines = wrapLabel(store.name, Math.max(6, Math.floor(box.width / (fontSize * 0.62))));
        const text = document.createElementNS(SVG_NS, "text");
        text.setAttribute("class", "zone-label");
        text.setAttribute("font-size", String(fontSize));
        text.setAttribute("text-anchor", "middle");
        lines.forEach((line, i) => {
          const tspan = document.createElementNS(SVG_NS, "tspan");
          tspan.setAttribute("x", String(cx));
          tspan.setAttribute("y", String(cy + fontSize * (i + 1.2)));
          tspan.textContent = line;
          text.appendChild(tspan);
        });
        overlay.appendChild(text);
      }
      if (isSelected) {
        // Pin: the tip touches the middle of the shop, the head is above it; same size at any zoom.
        const size = unitsForPixels(PIN_PIXELS, view, holder.clientWidth) / 42;
        const pin = document.createElementNS(SVG_NS, "g");
        pin.setAttribute("class", "map-pin");
        pin.setAttribute("transform", `translate(${cx} ${cy}) scale(${size})`);
        pin.innerHTML =
          '<path d="M0 0 C-4 -10 -15 -17 -15 -29 A15 15 0 1 1 15 -29 C15 -17 4 -10 0 0 Z"/><circle cx="0" cy="-29" r="5.5"/>';
        overlay.appendChild(pin);
      }
    }
    svg.appendChild(overlay);
  }, [floor, view, selectedSlug, storeBySlug, lang, t.emptyZone, t.liftAction, t.escalatorAction, t.legendEntrance]);

  // Bring the selected shop into view when it is outside the zoomed part.
  useEffect(() => {
    const svg = holderRef.current?.querySelector("svg");
    const base = baseRef.current;
    if (!svg || !base || !selected?.zone || selected.floor !== floor?.number || selected.building !== floor?.building.code) return;
    const el = svg.querySelector<SVGGraphicsElement>(`[id="${CSS.escape(selected.zone)}"]`);
    if (!el) return;
    const box = el.getBBox();
    setView((v) => {
      if (!v) return v;
      const inside = box.x >= v.x && box.y >= v.y && box.x + box.width <= v.x + v.w && box.y + box.height <= v.y + v.h;
      return inside ? v : centerOn(v, box.x + box.width / 2, box.y + box.height / 2, base);
    });
  }, [selected, floorKey]);

  // Keep keyboard focus on the zone the user chose (the effect above recreates nothing but attributes).
  useEffect(() => {
    if (!focusZone) return;
    holderRef.current?.querySelector<SVGElement>(`[id="${CSS.escape(focusZone)}"]`)?.focus();
  }, [focusZone, view]);

  // Drag to pan, two fingers to zoom. Small movements still count as a click on a shop.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, pinch: 0 });

  function zoomButton(factor: number) {
    const base = baseRef.current;
    if (!view || !base) return;
    setView(zoomAt(view, factor, view.x + view.w / 2, view.y + view.h / 2, base));
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = { moved: 0, pinch: 0 };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId);
    const holder = holderRef.current;
    const base = baseRef.current;
    if (!prev || !holder || !base || !view) return;
    const now = { x: e.clientX, y: e.clientY };
    const rect = holder.getBoundingClientRect();

    if (pointers.current.size === 1) {
      gesture.current.moved += Math.abs(now.x - prev.x) + Math.abs(now.y - prev.y);
      if (gesture.current.moved > DRAG_THRESHOLD) {
        holder.setPointerCapture(e.pointerId);
        setView(panBy(view, now.x - prev.x, now.y - prev.y, rect.width, base));
      }
    } else if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const before = Math.hypot(prev.x - other.x, prev.y - other.y);
        const after = Math.hypot(now.x - other.x, now.y - other.y);
        const midX = view.x + (((now.x + other.x) / 2 - rect.left) / rect.width) * view.w;
        const midY = view.y + (((now.y + other.y) / 2 - rect.top) / rect.height) * view.h;
        if (before > 0) setView(zoomAt(view, after / before, midX, midY, base));
        gesture.current.moved = DRAG_THRESHOLD + 1;
      }
    }
    pointers.current.set(e.pointerId, now);
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (gesture.current.moved > DRAG_THRESHOLD) return;
    const kind = decorKind(e.target as Element);
    if (kind) return pressDecor(kind);
    const zone = (e.target as Element).closest?.(".zone");
    if (zone?.id) selectZone(zone.id);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Enter" && e.key !== " ") return;
    const kind = decorKind(e.target as Element);
    if (kind) {
      e.preventDefault();
      return pressDecor(kind);
    }
    const zone = (e.target as Element).closest?.(".zone");
    if (zone?.id) {
      e.preventDefault();
      selectZone(zone.id);
    }
  }

  if (!floor) return <p className="notice">{t.none}</p>;

  const floorStores = floor.zones
    .map((z) => (z.store ? storeBySlug.get(z.store) : undefined))
    .filter((s): s is MapStore => s !== undefined)
    .sort((a, b) => a.name.localeCompare(b.name));
  const selectedFloor = floors.find((f) => f.number === selected?.floor && f.building.code === selected?.building);
  const selectedIsHere = selectedFloor !== undefined && selectedFloor === floor;
  const floorName = (n: number) => tr(buildingFloors.find((f) => f.number === n)?.name ?? { uz: `${n}`, ru: `${n}` }, lang);
  const placeOf = (f: MapFloor) => fill(t.where, { building: tr(f.building.name, lang), floor: tr(f.name, lang) });
  const goToSelected = () =>
    selectedFloor && setQuery({ building: selectedFloor.building.code, floor: selectedFloor.number });

  return (
    <div className="map-layout">
      <div ref={mainRef} className={expanded ? "map-main map-expanded" : "map-main"}>
        {/* Which block's plan this is, and the other blocks one tap away (developer, 2026-12-17). */}
        <div className="building-tabs" role="group" aria-label={t.buildings}>
          {buildings.map((b) => (
            <button
              key={b.code}
              type="button"
              aria-pressed={b.code === building?.code}
              onClick={() => {
                setInfo(null);
                // Same floor number in the other block when it has one.
                setQuery({ building: b.code, floor: floor.number });
              }}
            >
              {tr(b.name, lang)}
            </button>
          ))}
        </div>
        <h2 className="map-where">{placeOf(floor)}</h2>
        <div className="map-toolbar">
          <div className="floor-tabs" role="group" aria-label={t.floors}>
            {buildingFloors.map((f) => (
              <button
                key={f.number}
                type="button"
                aria-pressed={f.number === floor.number}
                onClick={() => {
                  setInfo(null);
                  setQuery({ floor: f.number });
                }}
              >
                {tr(f.name, lang)}
              </button>
            ))}
          </div>
          <div className="zoom-buttons">
            <button type="button" onClick={() => zoomButton(1.5)} aria-label={t.zoomIn} title={t.zoomIn}>
              <Icon name="plus" size={20} />
            </button>
            <button type="button" onClick={() => zoomButton(1 / 1.5)} aria-label={t.zoomOut} title={t.zoomOut}>
              <Icon name="minus" size={20} />
            </button>
            <button type="button" onClick={() => setView(baseRef.current)} aria-label={t.reset} title={t.reset}>
              <Icon name="reset" size={20} />
            </button>
            <button
              type="button"
              onClick={toggleExpanded}
              aria-pressed={expanded}
              aria-label={expanded ? t.exitFullscreen : t.fullscreen}
              title={expanded ? t.exitFullscreen : t.fullscreen}
            >
              <Icon name={expanded ? "close" : "expand"} size={20} />
            </button>
          </div>
        </div>

        {/* Which shop is marked, right above the plan: on a phone the side panel is far below. */}
        {selected && (
          <p className="map-current">
            <Icon name="pin" size={20} /> <strong>{selected.name}</strong>
            {selectedFloor ? ` · ${placeOf(selectedFloor)}` : ""}
            {!selectedIsHere && selectedFloor && (
              <>
                {" "}
                <button type="button" className="link-button" onClick={goToSelected}>
                  {t.goToFloor}
                </button>
              </>
            )}
          </p>
        )}

        {info && (
          <div className="map-info" role="status">
            {info.kind === "lift" && (
              <>
                <p>{t.liftInfo}</p>
                <div className="map-info-floors">
                  {buildingFloors.map((f) => (
                    <button
                      key={f.number}
                      type="button"
                      aria-pressed={f.number === floor.number}
                      onClick={() => setQuery({ floor: f.number })}
                    >
                      {tr(f.name, lang)}
                    </button>
                  ))}
                </div>
              </>
            )}
            {info.kind === "escalator" && (
              <p>
                {info.from === floor.number
                  ? t.escalatorNone
                  : fill(t.escalatorInfo, { from: floorName(info.from), to: tr(floor.name, lang) })}
              </p>
            )}
            {info.kind === "entrance" && <p>{t.entranceInfo}</p>}
            <button type="button" className="map-info-close" onClick={() => setInfo(null)} aria-label={t.close}>
              <Icon name="close" size={20} />
            </button>
          </div>
        )}

        <div
          ref={holderRef}
          key={floorKey}
          className="floor-map"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
          onKeyDown={onKeyDown}
          // Our own plan files from public/maps (see lib/floorPlans.ts), not user input.
          dangerouslySetInnerHTML={{ __html: floor.svg }}
        />
        <p className="map-hint">{t.hint}</p>
        <ul className="map-legend">
          {floor.zones.some((z) => !z.store) && (
            <li><span className="legend-swatch swatch-empty" />{t.legendEmpty}</li>
          )}
          <li><span className="legend-icon">⇵</span>{t.legendLift}</li>
          <li><span className="legend-icon">⟋</span>{t.legendEscalator}</li>
          {floor.svg.includes("decor-icon entrance") && <li><span className="legend-icon">→</span>{t.legendEntrance}</li>}
        </ul>
      </div>

      <aside className="map-side">
        {/* The choice is also written as text, so nobody has to rely on the red colour. */}
        <section className="map-selected" aria-live="polite">
          <h2>{t.selected}</h2>
          {selected ? (
            <>
              <p className="map-selected-name">{selected.name}</p>
              <p className="muted">{selectedFloor ? placeOf(selectedFloor) : ""}</p>
              <p className="map-actions">
                <Link href={`/${lang}/stores/${selected.slug}`}>{t.openCard}</Link>
                {!selectedIsHere && selectedFloor && (
                  <button type="button" className="link-button" onClick={goToSelected}>
                    {t.goToFloor}
                  </button>
                )}
              </p>
            </>
          ) : (
            <p className="muted">{t.none}</p>
          )}
        </section>

        <section>
          <h2>{t.onThisFloor}</h2>
          <ul className="floor-store-list">
            {floorStores.map((s) => (
              <li key={s.slug}>
                <button
                  type="button"
                  aria-pressed={s.slug === selectedSlug}
                  onClick={() => pickFromList(s.slug)}
                >
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
