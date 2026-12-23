"use client";

// The 3D shop picker page body. Holds the selection (complex -> building -> floor -> shop) and shows it twice:
// in the 3D scene (loaded only on this page, only in the browser) and as plain lists and cards that always work.
import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { BUILDINGS, getBuilding, getShop, shopsIn, shopsOn } from "../../lib/demo3d/data";
import { otherTime, type TimeOfDay } from "../../lib/demo3d/daynight";
import { fromSearch, levelOf, normalize, selectShop, step, toSearch, trail, up, type Selection } from "../../lib/demo3d/navigation";
import { isSoftwareRenderer } from "../../lib/demo3d/quality";
import { launchedFromTelegram, loadTelegramScript } from "../../lib/demo3d/telegram";
import { fill } from "../../lib/i18n";
import { tr, type Locale } from "../../lib/locale";
import { ShopCard, ShopDetail, StatusIcon, type T3 } from "./ShopParts";

// three.js + React Three Fiber are ~250 KB gzipped: a separate chunk, fetched only when this page decides on 3D.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

type Mode = { kind: "checking" } | { kind: "3d" } | { kind: "list"; reason: "nowebgl" | "slow" | "error" | "user" };

/** Can this browser draw 3D, and with a real graphics card? */
function probeWebGL(): "none" | "software" | "ok" {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return "none";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // browsers allow only a few contexts at once
    return isSoftwareRenderer(renderer) ? "software" : "ok";
  } catch {
    return "none";
  }
}

/** Any crash inside the 3D scene switches the page to the list instead of a blank screen. */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Explorer({ lang, t, siteName }: { lang: Locale; t: T3; siteName: string }) {
  const [sel, setSel] = useState<Selection>({});
  const [mode, setMode] = useState<Mode>({ kind: "checking" });
  const [now, setNow] = useState<Date | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("day");
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const root = useRef<HTMLElement>(null);

  // Read the address and decide 3D or list once, in the browser. Not useSearchParams: that would keep the whole page
  // out of the static HTML, so visitors would wait for the script to see even the title.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSel(fromSearch(params));
    const wantList = params.get("view") === "list";
    const webgl = probeWebGL();
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (wantList || saveData) setMode({ kind: "list", reason: "user" });
    else if (webgl === "none") setMode({ kind: "list", reason: "nowebgl" });
    else if (webgl === "software") setMode({ kind: "list", reason: "slow" });
    else setMode({ kind: "3d" });
    if (launchedFromTelegram(window.location.hash)) loadTelegramScript();
  }, []);

  // "Hozir yopiq" depends on the clock: refresh every minute.
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Keep the URL in step (shareable link) without a server round trip; the hash (Telegram launch data) stays.
  useEffect(() => {
    if (mode.kind === "checking") return; // not decided yet: leave ?view=list in place
    const search = new URLSearchParams(toSearch(sel));
    if (mode.kind === "list" && mode.reason === "user") search.set("view", "list");
    const q = search.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`);
  }, [sel, mode]);

  // Fullscreen takes the whole section (toolbar, scene and lists), so Reset / Previous / Next stay at hand.
  // Not offered where the browser cannot do it (iPhone Safari, some web views).
  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const onChange = () => setFullscreen(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen().catch(() => setCanFullscreen(false));
  }, []);

  const go = useCallback((next: Selection) => setSel(normalize(next)), []);
  const onSlow = useCallback(() => setMode({ kind: "list", reason: "slow" }), []);
  const onError = useCallback(() => setMode({ kind: "list", reason: "error" }), []);

  const level = levelOf(sel);
  const shop = getShop(sel.shop);
  const building = getBuilding(sel.building);

  const crumbLabel = useCallback(
    (s: Selection, lvl: ReturnType<typeof levelOf>) => {
      if (lvl === "complex") return t.complex;
      if (lvl === "building") return tr(getBuilding(s.building)!.name, lang);
      if (lvl === "floor") return fill(t.floorN, { n: s.floor! });
      return getShop(s.shop)!.name;
    },
    [lang, t],
  );
  const crumbs = useMemo(() => trail(sel), [sel]);
  const announcement = level === "complex" ? "" : fill(t.selected, { name: crumbLabel(sel, level) });

  const notice =
    mode.kind === "list"
      ? { nowebgl: t.fallbackNoWebgl, slow: t.fallbackSlow, error: t.fallbackError, user: t.fallbackUser }[mode.reason]
      : null;

  // The visitor asked for the list: the 3D frame goes away. The page gave up on 3D by itself: the frame stays, with the
  // reason in it, so nothing jumps under the visitor's finger.
  const framed = mode.kind !== "list" || mode.reason !== "user";
  const noticeBody = (
    <>
      {notice}{" "}
      {mode.kind === "list" && mode.reason !== "nowebgl" && mode.reason !== "error" && (
        <button type="button" className="d3-link" onClick={() => setMode({ kind: "3d" })}>
          {t.view3d}
        </button>
      )}
    </>
  );

  return (
    <section className="d3" aria-labelledby="d3-title" ref={root}>
      <div className="d3-head">
        <h1 id="d3-title" className="d3-title">
          {t.title}
        </h1>
        <span className="d3-badge">{t.demo}</span>
      </div>
      <p className="d3-muted">{t.intro}</p>

      <nav aria-label={t.breadcrumb} className="d3-crumbs">
        <ol>
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={c.level}>
                {last ? (
                  <span aria-current="location">{crumbLabel(c.sel, c.level)}</span>
                ) : (
                  <button type="button" onClick={() => go(c.sel)}>
                    {crumbLabel(c.sel, c.level)}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Always visible (sticky) in both modes. */}
      <div className="d3-toolbar" role="toolbar" aria-label={t.controls}>
        <button type="button" className="d3-btn" onClick={() => setSel((s) => normalize(up(s)))} disabled={level === "complex"}>
          <span aria-hidden="true">←</span> {t.back}
        </button>
        <button
          type="button"
          className="d3-btn"
          onClick={() => {
            go({});
            setResetKey((k) => k + 1);
          }}
        >
          <span aria-hidden="true">⟲</span> {t.reset}
        </button>
        <button type="button" className="d3-btn" onClick={() => setSel((s) => normalize(step(s, -1)))} aria-label={t.prev}>
          <span aria-hidden="true">‹</span> <span className="d3-btn-text">{t.prev}</span>
        </button>
        <button type="button" className="d3-btn" onClick={() => setSel((s) => normalize(step(s, 1)))} aria-label={t.next}>
          <span className="d3-btn-text">{t.next}</span> <span aria-hidden="true">›</span>
        </button>
      </div>

      {!framed ? (
        <p className="d3-notice" role="status">
          {noticeBody}
        </p>
      ) : mode.kind === "list" ? (
        <div className="d3-stage d3-stage--off">
          <p className="d3-notice" role="status">
            {noticeBody}
          </p>
        </div>
      ) : (
        <div className="d3-stage">
          {mode.kind === "3d" ? (
            <SceneBoundary onError={onError}>
              <Scene
                selection={sel}
                onSelect={go}
                onSlow={onSlow}
                onError={onError}
                resetKey={resetKey}
                lang={lang}
                t={t}
                timeOfDay={timeOfDay}
                now={now}
                title={siteName}
              />
            </SceneBoundary>
          ) : null}
          {/* Floor picker inside the scene, as in apartment catalogues: open a floor or switch floors without leaving
              the 3D view. Top floor first, like a lift panel; the last button shows the whole building again. */}
          {mode.kind === "3d" && building && (
            <div className="d3-floorpick" role="group" aria-label={t.floorPicker}>
              {[...building.floors].reverse().map((f) => (
                <button
                  key={f}
                  type="button"
                  className="d3-floorpick-btn"
                  aria-pressed={sel.floor === f}
                  aria-label={fill(t.floorN, { n: f })}
                  onClick={() => go({ building: building.id, floor: f })}
                >
                  {f}
                </button>
              ))}
              <button
                type="button"
                className="d3-floorpick-btn"
                aria-pressed={level === "building"}
                aria-label={t.wholeBuilding}
                title={t.wholeBuilding}
                onClick={() => go({ building: building.id })}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="3" width="14" height="18" rx="1" />
                  <path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M11 21v-3h2v3" />
                </svg>
              </button>
            </div>
          )}
          <div className="d3-stage-tools">
            <button
              type="button"
              className="d3-btn d3-btn--small"
              onClick={() => setTimeOfDay(otherTime)}
              aria-pressed={timeOfDay === "night"}
              aria-label={t.timeOfDay}
            >
              <span aria-hidden="true">{timeOfDay === "day" ? "☀" : "☾"}</span> {timeOfDay === "day" ? t.dayView : t.nightView}
            </button>
            {canFullscreen && (
              <button type="button" className="d3-btn d3-btn--small" onClick={toggleFullscreen} aria-label={fullscreen ? t.exitFullscreen : t.fullscreen}>
                <span aria-hidden="true">{fullscreen ? "⤡" : "⤢"}</span>
              </button>
            )}
          </div>
          <p className="d3-stage-loading" aria-hidden="true">
            {t.loading3d}
          </p>
          <span className="d3-badge d3-stage-badge">{t.demo}</span>
          <p className="d3-concept">{t.concept}</p>
        </div>
      )}
      {mode.kind === "3d" && (level === "floor" || level === "shop") && (
        <p className="d3-legend">
          <span>{t.legend}</span>
          <span className="d3-status d3-status--open">
            <StatusIcon status="open" />
            {t.statusOpen}
          </span>
          <span className="d3-status d3-status--closed_now">
            <StatusIcon status="closed_now" />
            {t.statusClosedNow}
          </span>
          <span className="d3-status d3-status--temporarily_closed">
            <StatusIcon status="temporarily_closed" />
            {t.statusTemporarilyClosed}
          </span>
        </p>
      )}
      {/* Hidden, not removed, while there is no 3D in the frame: the lists below keep their place. */}
      {framed && (
        <p className="d3-hint" style={mode.kind === "list" ? { visibility: "hidden" } : undefined}>
          {t.hint}
        </p>
      )}
      {framed && (
        <p className="d3-switch" style={mode.kind !== "3d" ? { visibility: "hidden" } : undefined}>
          <button type="button" className="d3-link" onClick={() => setMode({ kind: "list", reason: "user" })}>
            {t.viewList}
          </button>
        </p>
      )}

      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>

      {shop && <ShopDetail shop={shop} now={now} lang={lang} t={t} />}

      {level === "complex" && (
        <>
          <h2 className="d3-h2">{t.buildings}</h2>
          <ul className="d3-tiles">
            {BUILDINGS.map((b) => (
              <li key={b.id}>
                <button type="button" className="d3-tile" onClick={() => go({ building: b.id })}>
                  <span className="d3-tile-title">{tr(b.name, lang)}</span>
                  <span className="d3-muted">
                    {fill(t.floorsCount, { count: b.floors.length })} · {fill(t.shopsCount, { count: shopsIn(b.id).length })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* A building opened by its name: every floor with the names of its sections, top floor first.
          A section name opens that section; the floor name opens the floor plan. */}
      {level === "building" && building && (
        <>
          <h2 className="d3-h2">{fill(t.sectionsIn, { name: tr(building.name, lang) })}</h2>
          <div className="d3-floor-sections">
            {[...building.floors].reverse().map((f) => (
              <section key={f} aria-labelledby={`d3-floor-${f}`}>
                <h3 id={`d3-floor-${f}`} className="d3-floor-head">
                  <button type="button" className="d3-link" onClick={() => go({ building: building.id, floor: f })}>
                    {fill(t.floorN, { n: f })}
                  </button>
                  <span className="d3-muted d3-small">{fill(t.shopsCount, { count: shopsOn(building.id, f).length })}</span>
                </h3>
                <ul className="d3-section-chips">
                  {shopsOn(building.id, f).map((s) => (
                    <li key={s.id}>
                      <button type="button" className="d3-chip" onClick={() => go(selectShop(s.id))}>
                        {s.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      {(level === "floor" || level === "shop") && building && sel.floor !== undefined && (
        <>
          <h2 className="d3-h2">
            {t.shopsOnFloor}: {tr(building.name, lang)}, {fill(t.floorN, { n: sel.floor })}
          </h2>
          <ul className="d3-cards">
            {shopsOn(building.id, sel.floor).map((s) => (
              <ShopCard
                key={s.id}
                shop={s}
                selected={s.id === sel.shop}
                now={now}
                lang={lang}
                t={t}
                onSelect={(id) => go(selectShop(id))}
              />
            ))}
          </ul>
        </>
      )}

      <p className="d3-muted d3-small">{t.synthetic}</p>
    </section>
  );
}
