/**
 * Structured data (schema.org JSON-LD) for search engines: ShoppingCenter on the home page, Store on store pages.
 * Built only from what the backend returns; an empty field is left out, never filled with a guess.
 * openingHours is left out on purpose: working hours are free text ("10:00–22:00", "har kuni ..."), and turning
 * them into schema.org's "Mo-Su 10:00-22:00" would be a guess.
 */
import type { MallInfo, StoreDetail } from "./api";
import { telegramHref } from "./contact";
import { tr, type Locale } from "./locale";

type Json = Record<string, unknown>;

/** Drops "", null, undefined and empty lists, so no empty property reaches the page. */
function compact(obj: Json): Json {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== "" && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)),
  );
}

/** Uploaded files come as "/media/..."; search engines need a full address. */
export function absolute(url: string, base: string): string {
  if (!url) return "";
  return /^https?:\/\//.test(url) ? url : `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function mallPlace(mall: MallInfo, lang: Locale, base: string): Json {
  return compact({
    "@type": "ShoppingCenter",
    name: mall.name,
    url: `${base}/${lang}`,
    address: tr(mall.address, lang),
    telephone: mall.phone,
  });
}

export function mallJsonLd(mall: MallInfo, lang: Locale, base: string): Json {
  return {
    "@context": "https://schema.org",
    ...mallPlace(mall, lang, base),
    ...compact({
      description: tr(mall.about, lang),
      sameAs: mall.telegram ? [telegramHref(mall.telegram)] : [],
    }),
  };
}

export function storeJsonLd(store: StoreDetail, mall: MallInfo | null, lang: Locale, base: string): Json {
  return compact({
    "@context": "https://schema.org",
    "@type": "Store",
    name: store.name,
    url: `${base}/${lang}/stores/${encodeURIComponent(store.slug)}`,
    description: tr(store.description, lang) || tr(store.product_types, lang),
    telephone: store.phone,
    image: [store.photo_url, ...store.photos].filter(Boolean).filter((u, i, all) => all.indexOf(u) === i).map((u) => absolute(u, base)),
    sameAs: store.telegram ? [telegramHref(store.telegram)] : [],
    address: mall ? tr(mall.address, lang) : "",
    containedInPlace: mall ? mallPlace(mall, lang, base) : null,
  });
}

/** JSON inside <script>: "<" is escaped so a text with "</script>" cannot end the tag (Next.js docs advice). */
export function jsonLdHtml(data: Json): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
