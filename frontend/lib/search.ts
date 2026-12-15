import type { Category, StoreSummary } from "./api";

// Every apostrophe-like character people type in Uzbek: ' ` ´ ‘ ’ ʻ ʼ
const APOSTROPHES = /['`\u00B4\u2018\u2019\u02BB\u02BC]/g;

/**
 * Make text comparable: lower case, no apostrophes (o'yinchoq = oʻyinchoq = oyinchoq),
 * single spaces. Works for Latin and Cyrillic. Cyrillic is NOT converted to Latin.
 */
export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(APOSTROPHES, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type StoreFilters = { q: string; category: string; floor: string };

/** All words of the query must appear in the store's name, goods (uz+ru) or category names (uz+ru). */
export function filterStores(
  stores: StoreSummary[],
  categories: Category[],
  { q, category, floor }: StoreFilters,
): StoreSummary[] {
  const words = normalize(q).split(" ").filter(Boolean);
  const categoryNames = new Map(categories.map((c) => [c.slug, `${c.name.uz} ${c.name.ru}`]));

  return stores.filter((store) => {
    if (category && !store.categories.includes(category)) return false;
    if (floor && String(store.floor) !== floor) return false;
    if (words.length === 0) return true;
    const haystack = normalize(
      [
        store.name,
        store.product_types.uz,
        store.product_types.ru,
        ...store.categories.map((slug) => categoryNames.get(slug) ?? ""),
      ].join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
}
