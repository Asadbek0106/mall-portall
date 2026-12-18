"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { searchToCount, track } from "../lib/analytics";
import type { Category, StoreSummary } from "../lib/api";
import type { Dictionary } from "../lib/i18n";
import { fill } from "../lib/i18n";
import { tr, type Locale, type Translated } from "../lib/locale";
import { mapHref, placeLabel, type BuildingRef } from "../lib/place";
import { searchStores } from "../lib/search";
import StorePhoto from "./StorePhoto";

type Props = {
  lang: Locale;
  t: Dictionary["stores"];
  stores: StoreSummary[];
  categories: Category[];
  floors: { number: number; name: Translated }[];
  buildings: BuildingRef[];
};

export default function StoreBrowser({ lang, t, stores, categories, floors, buildings }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Filters live in the URL (?q=&category=&building=&floor=), so a link can be shared and Back works.
  const [q, setQ] = useState(params.get("q") ?? "");
  const category = params.get("category") ?? "";
  const floor = params.get("floor") ?? "";
  const building = params.get("building") ?? "";

  function update(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) sp.set(key, value);
      else sp.delete(key);
    }
    const query = sp.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const { stores: results, approximate } = useMemo(
    () => searchStores(stores, categories, { q, category, floor, building }),
    [stores, categories, q, category, floor, building],
  );
  // TZ 3 analytics: count a search once the visitor stops typing (1 s), with how many stores it found.
  const lastCounted = useRef("");
  useEffect(() => {
    const query = searchToCount(q, lastCounted.current);
    if (!query) return;
    const timer = setTimeout(() => {
      lastCounted.current = query;
      track({ kind: "search", query, results: results.length }, lang);
    }, 1000);
    return () => clearTimeout(timer);
  }, [q, results.length, lang]);
  // Suggestions for an empty result: categories that have at least one store.
  const usedCategories = categories.filter((c) => stores.some((s) => s.categories.includes(c.slug)));
  const categoryName = new Map(categories.map((c) => [c.slug, tr(c.name, lang)]));
  const hasFilters = Boolean(q || category || floor || building);
  // Developer, 2026-12-17: the page starts with the 4 blocks; a block shows its own stores.
  // A search or filter without a block still searches all blocks, so nothing becomes harder to find.
  const chosen = buildings.find((b) => b.code === building);
  const showList = Boolean(chosen || q || category || floor);
  const countIn = (code: string) => stores.filter((s) => s.building === code).length;

  return (
    <>
      <section aria-labelledby="buildings-title" className="building-picker">
        <h2 id="buildings-title">{t.buildingsTitle}</h2>
        <ul className="building-cards">
          {buildings.map((b) => (
            <li key={b.code}>
              <button
                type="button"
                aria-pressed={b.code === building}
                onClick={() => update({ building: b.code === building ? "" : b.code })}
              >
                <span className="building-card-name">{tr(b.name, lang)}</span>
                <span className="building-card-count">{fill(t.storesCount, { count: countIn(b.code) })}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {chosen && (
        <div className="building-head">
          <h2>{fill(t.storesIn, { name: tr(chosen.name, lang) })}</h2>
          <button type="button" className="link-button" onClick={() => update({ building: "" })}>
            ← {t.allBuildings}
          </button>
        </div>
      )}

      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="field field-search">
          <span>{t.searchLabel}</span>
          <input
            type="search"
            value={q}
            placeholder={t.searchPlaceholder}
            onChange={(e) => {
              setQ(e.target.value);
              update({ q: e.target.value.trim() });
            }}
          />
        </label>
        <label className="field">
          <span>{t.category}</span>
          <select value={category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">{t.allCategories}</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {tr(c.name, lang)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t.floor}</span>
          <select value={floor} onChange={(e) => update({ floor: e.target.value })}>
            <option value="">{t.allFloors}</option>
            {floors.map((f) => (
              <option key={f.number} value={String(f.number)}>
                {tr(f.name, lang)}
              </option>
            ))}
          </select>
        </label>
      </form>

      {!showList ? (
        <p className="notice">{t.pickBuilding}</p>
      ) : (
      <>
      <div className="results-bar">
        <p aria-live="polite">{fill(t.found, { count: results.length })}</p>
        {hasFilters && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setQ("");
              update({ q: "", category: "", floor: "", building: "" });
            }}
          >
            {t.reset}
          </button>
        )}
      </div>

      {approximate && <p className="notice">{t.approximate}</p>}
      {results.length === 0 ? (
        <div className="notice">
          <p>{t.empty}</p>
          {usedCategories.length > 0 && (
            <>
              <p>{t.suggest}</p>
              <ul className="chips">
                {usedCategories.map((c) => (
                  <li key={c.slug}>
                    <button
                      type="button"
                      className="chip"
                      onClick={() => {
                        setQ("");
                        update({ q: "", category: c.slug, floor: "", building: "" });
                      }}
                    >
                      {tr(c.name, lang)}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : (
        <ul className="store-grid">
          {results.map((store) => (
            <li key={store.slug} className="store-item">
              <Link href={`/${lang}/stores/${store.slug}`} className="store-card">
                <StorePhoto name={store.name} url={store.photo_url} />
                <div className="store-card-body">
                  <h2>{store.name}</h2>
                  <p className="muted">{tr(store.product_types, lang)}</p>
                  <p className="meta">
                    {placeLabel(store, buildings, lang, t.floorN) || t.noFloor}
                    {store.categories.length > 0 && " · "}
                    {store.categories.map((s) => categoryName.get(s)).filter(Boolean).join(", ")}
                  </p>
                </div>
              </Link>
              {store.zone && (
                <Link href={mapHref(lang, store)} className="map-link">
                  📍 {t.showOnMap}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
      </>
      )}
    </>
  );
}
