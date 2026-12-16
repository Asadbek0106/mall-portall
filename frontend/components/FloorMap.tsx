"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import type { Zone } from "../lib/api";
import type { Dictionary } from "../lib/i18n";
import { tr, type Locale, type Translated } from "../lib/locale";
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

export type MapFloor = { number: number; name: Translated; svg: string; zones: Zone[] };
type MapStore = { slug: string; name: string; floor: number | null; zone: string | null };

type Props = { lang: Locale; t: Dictionary["map"]; floors: MapFloor[]; stores: MapStore[] };

const SVG_NS = "http://www.w3.org/2000/svg";
const PIN_PIXELS = 40;
const DRAG_THRESHOLD = 6;

export default function FloorMap({ lang, t, floors, stores }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const storeBySlug = useMemo(() => new Map(stores.map((s) => [s.slug, s])), [stores]);
  const selectedSlug = params.get("store") ?? "";
  const selected = storeBySlug.get(selectedSlug) ?? null;

  // The open floor: ?floor=, else the selected shop's floor, else the first floor.
  const requestedFloor = Number(params.get("floor")) || selected?.floor || floors[0]?.number;
  const floor = floors.find((f) => f.number === requestedFloor) ?? floors[0];

  const holderRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<View | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [focusZone, setFocusZone] = useState<string | null>(null);

  function setQuery(next: { floor?: number; store?: string }) {
    const sp = new URLSearchParams(params.toString());
    if (next.floor !== undefined) sp.set("floor", String(next.floor));
    if (next.store !== undefined) {
      if (next.store) sp.set("store", next.store);
      else sp.delete("store");
    }
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  }

  function selectZone(code: string) {
    const zone = floor?.zones.find((z) => z.code === code);
    if (!zone) return;
    setFocusZone(code);
    setQuery({ floor: floor.number, store: zone.store ?? "" });
  }

  // A new floor starts with the whole plan visible.
  useEffect(() => {
    const svg = holderRef.current?.querySelector("svg");
    const base = parseViewBox(svg?.getAttribute("viewBox") ?? null);
    baseRef.current = base;
    setView(base);
  }, [floor?.number]);

  // Draw the state onto the plan: zone colours, shop names, keyboard access and the red pin.
  useEffect(() => {
    const holder = holderRef.current;
    const svg = holder?.querySelector("svg");
    if (!holder || !svg || !floor || !view) return;
    svg.setAttribute("viewBox", toViewBox(view));
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", tr(floor.name, lang));
    svg.querySelectorAll(".map-overlay").forEach((el) => el.remove());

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
  }, [floor, view, selectedSlug, storeBySlug, lang, t.emptyZone]);

  // Bring the selected shop into view when it is outside the zoomed part.
  useEffect(() => {
    const svg = holderRef.current?.querySelector("svg");
    const base = baseRef.current;
    if (!svg || !base || !selected?.zone || selected.floor !== floor?.number) return;
    const el = svg.querySelector<SVGGraphicsElement>(`[id="${CSS.escape(selected.zone)}"]`);
    if (!el) return;
    const box = el.getBBox();
    setView((v) => {
      if (!v) return v;
      const inside = box.x >= v.x && box.y >= v.y && box.x + box.width <= v.x + v.w && box.y + box.height <= v.y + v.h;
      return inside ? v : centerOn(v, box.x + box.width / 2, box.y + box.height / 2, base);
    });
  }, [selected, floor?.number]);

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
    const zone = (e.target as Element).closest?.(".zone");
    if (zone?.id) selectZone(zone.id);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Enter" && e.key !== " ") return;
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
  const selectedFloor = floors.find((f) => f.number === selected?.floor);
  const selectedIsHere = selected?.floor === floor.number;

  return (
    <div className="map-layout">
      <div className="map-main">
        <div className="map-toolbar">
          <div className="floor-tabs" role="group" aria-label={t.floors}>
            {floors.map((f) => (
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
          <div className="zoom-buttons">
            <button type="button" onClick={() => zoomButton(1.5)} aria-label={t.zoomIn} title={t.zoomIn}>
              +
            </button>
            <button type="button" onClick={() => zoomButton(1 / 1.5)} aria-label={t.zoomOut} title={t.zoomOut}>
              −
            </button>
            <button type="button" onClick={() => setView(baseRef.current)} aria-label={t.reset} title={t.reset}>
              ⤢
            </button>
          </div>
        </div>

        <div
          ref={holderRef}
          key={floor.number}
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
          <li><span className="legend-swatch swatch-empty" />{t.legendEmpty}</li>
          <li><span className="legend-icon">⇵</span>{t.legendLift}</li>
          <li><span className="legend-icon">⟋</span>{t.legendEscalator}</li>
          {floor.number === floors[0]?.number && <li><span className="legend-icon">←</span>{t.legendEntrance}</li>}
        </ul>
      </div>

      <aside className="map-side">
        {/* The choice is also written as text, so nobody has to rely on the red colour. */}
        <section className="map-selected" aria-live="polite">
          <h2>{t.selected}</h2>
          {selected ? (
            <>
              <p className="map-selected-name">{selected.name}</p>
              <p className="muted">{selectedFloor ? tr(selectedFloor.name, lang) : ""}</p>
              <p className="map-actions">
                <Link href={`/${lang}/stores/${selected.slug}`}>{t.openCard}</Link>
                {!selectedIsHere && selected.floor && (
                  <button type="button" className="link-button" onClick={() => setQuery({ floor: selected.floor! })}>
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
                  onClick={() => setQuery({ floor: floor.number, store: s.slug })}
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
