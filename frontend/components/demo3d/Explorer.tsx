"use client";

// The 3D shop picker page body. Holds the selection (complex -> building -> floor -> shop) and shows it twice:
// in the 3D scene (loaded only on this page, only in the browser) and as plain lists and cards that always work.
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Component, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { BUILDINGS, getBuilding, getShop, shopsIn, shopsOn } from "../../lib/demo3d/data";
import { fromSearch, levelOf, normalize, selectShop, step, toSearch, trail, up, type Selection } from "../../lib/demo3d/navigation";
import { launchedFromTelegram, loadTelegramScript } from "../../lib/demo3d/telegram";
import { fill } from "../../lib/i18n";
import { tr, type Locale } from "../../lib/locale";
import { ShopCard, ShopDetail, type T3 } from "./ShopParts";

// three.js + React Three Fiber are ~250 KB gzipped: a separate chunk, fetched only when this page decides on 3D.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

type Mode = { kind: "checking" } | { kind: "3d" } | { kind: "list"; reason: "nowebgl" | "slow" | "error" | "user" };

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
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

export default function Explorer({ lang, t }: { lang: Locale; t: T3 }) {
  const params = useSearchParams();
  const [sel, setSel] = useState<Selection>(() => fromSearch(params));
  const [mode, setMode] = useState<Mode>({ kind: "checking" });
  const [now, setNow] = useState<Date | null>(null);
  const [resetKey, setResetKey] = useState(0);
  // Read once from the first render: the URL effect below rewrites the address bar later.
  const [wantList] = useState(() => params.get("view") === "list");

  // Decide 3D or list once, in the browser.
  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (wantList || saveData) setMode({ kind: "list", reason: "user" });
    else if (!hasWebGL()) setMode({ kind: "list", reason: "nowebgl" });
    else setMode({ kind: "3d" });
    if (launchedFromTelegram(window.location.hash)) loadTelegramScript();
  }, [wantList]);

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

  return (
    <section className="d3" aria-labelledby="d3-title">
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

      {mode.kind === "list" ? (
        <p className="d3-notice" role="status">
          {notice}{" "}
          {mode.reason !== "nowebgl" && mode.reason !== "error" && (
            <button type="button" className="d3-link" onClick={() => setMode({ kind: "3d" })}>
              {t.view3d}
            </button>
          )}
        </p>
      ) : (
        <div className="d3-stage">
          {mode.kind === "3d" ? (
            <SceneBoundary onError={onError}>
              <Scene selection={sel} onSelect={go} onSlow={onSlow} onError={onError} resetKey={resetKey} lang={lang} t={t} />
            </SceneBoundary>
          ) : null}
          <p className="d3-stage-loading" aria-hidden="true">
            {t.loading3d}
          </p>
          <span className="d3-badge d3-stage-badge">{t.demo}</span>
          <p className="d3-concept">{t.concept}</p>
        </div>
      )}
      {mode.kind !== "list" && <p className="d3-hint">{t.hint}</p>}
      {mode.kind === "3d" && (
        <p className="d3-switch">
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

      {level === "building" && building && (
        <>
          <h2 className="d3-h2">{t.floors}</h2>
          <ul className="d3-tiles">
            {building.floors.map((f) => (
              <li key={f}>
                <button type="button" className="d3-tile" onClick={() => go({ building: building.id, floor: f })}>
                  <span className="d3-tile-title">{fill(t.floorN, { n: f })}</span>
                  <span className="d3-muted">{fill(t.shopsCount, { count: shopsOn(building.id, f).length })}</span>
                </button>
              </li>
            ))}
          </ul>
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
