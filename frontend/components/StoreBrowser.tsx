"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import type { Category, StoreSummary } from "../lib/api";
import type { Dictionary } from "../lib/i18n";
import { fill } from "../lib/i18n";
import { tr, type Locale, type Translated } from "../lib/locale";
import { searchStores } from "../lib/search";
import StorePhoto from "./StorePhoto";

type Props = {
  lang: Locale;
  t: Dictionary["stores"];
  stores: StoreSummary[];
  categories: Category[];
  floors: { number: number; name: Translated }[];
};

export default function StoreBrowser({ lang, t, stores, categories, floors }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Filters live in the URL (?q=&category=&floor=), so a link can be shared and Back works.
  const [q, setQ] = useState(params.get("q") ?? "");
  const category = params.get("category") ?? "";
  const floor = params.get("floor") ?? "";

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
    () => searchStores(stores, categories, { q, category, floor }),
    [stores, categories, q, category, floor],
  );
  // Suggestions for an empty result: categories that have at least one store.
  const usedCategories = categories.filter((c) => stores.some((s) => s.categories.includes(c.slug)));
  const floorName = new Map(floors.map((f) => [f.number, tr(f.name, lang)]));
  const categoryName = new Map(categories.map((c) => [c.slug, tr(c.name, lang)]));
  const hasFilters = Boolean(q || category || floor);

  return (
    <>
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

      <div className="results-bar">
        <p aria-live="polite">{fill(t.found, { count: results.length })}</p>
        {hasFilters && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setQ("");
              update({ q: "", category: "", floor: "" });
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
                        update({ q: "", category: c.slug, floor: "" });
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
                    {store.floor ? floorName.get(store.floor) : t.noFloor}
                    {store.categories.length > 0 && " · "}
                    {store.categories.map((s) => categoryName.get(s)).filter(Boolean).join(", ")}
                  </p>
                </div>
              </Link>
              {store.zone && (
                <Link href={`/${lang}/map?floor=${store.floor}&store=${store.slug}`} className="map-link">
                  📍 {t.showOnMap}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
