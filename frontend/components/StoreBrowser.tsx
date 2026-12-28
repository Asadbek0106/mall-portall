"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { searchToCount, track } from "../lib/analytics";
import type { Category, StoreSummary } from "../lib/api";
import type { Dictionary } from "../lib/i18n";
import { isOpenNow } from "../lib/hours";
import { fill } from "../lib/i18n";
import { tr, type Locale, type Translated } from "../lib/locale";
import { mapHref, placeLabel, type BuildingRef } from "../lib/place";
import { searchStores } from "../lib/search";
import { useNow } from "../lib/useNow";
import FilterChips from "./FilterChips";
import Icon from "./Icon";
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
  const blockParam = params.get("building") ?? "";
  // An unknown block in an old link must not leave an empty list with no way to see why.
  const building = buildings.some((b) => b.code === blockParam) ? blockParam : "";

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
  const now = useNow();

  return (
    <>
      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="field">
          <span className="visually-hidden">{t.searchLabel}</span>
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
        <FilterChips
          scroll
          label={t.category}
          value={category}
          onChange={(value) => update({ category: value })}
          options={[{ value: "", label: t.all }, ...categories.map((c) => ({ value: c.slug, label: tr(c.name, lang) }))]}
        />
        <div className="filters-place">
          <div className="filter-group">
            <span aria-hidden="true">{t.floor}</span>
            <FilterChips
              label={t.floor}
              value={floor}
              onChange={(value) => update({ floor: value })}
              options={[
                { value: "", label: t.all, ariaLabel: t.allFloors },
                ...floors.map((f) => ({ value: String(f.number), label: String(f.number), ariaLabel: tr(f.name, lang) })),
              ]}
            />
          </div>
          {buildings.length > 1 && (
            <label className="filter-group">
              <span>{t.building}</span>
              <select value={building} onChange={(e) => update({ building: e.target.value })}>
                <option value="">{t.all}</option>
                {buildings.map((b) => (
                  <option key={b.code} value={b.code}>
                    {tr(b.name, lang)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </form>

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
                  <div className="store-card-top">
                    <h2>{store.name}</h2>
                    <OpenBadge t={t} hours={store.working_hours} now={now} />
                  </div>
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
                  <Icon name="pin" size={18} /> {t.showOnMap}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function OpenBadge({ t, hours, now }: { t: Dictionary["stores"]; hours: Translated; now: Date | null }) {
  const open = now && isOpenNow(hours, now);
  if (open === null) return null;
  return <span className={open ? "open-badge" : "open-badge open-badge-closed"}>{open ? t.open : t.closed}</span>;
}
