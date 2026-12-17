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

export type StoreFilters = { q: string; category: string; floor: string; building?: string };

// Uzbek Cyrillic -> Uzbek Latin (normalized form, apostrophes already dropped), so "пойабзал" finds "poyabzal".
const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh",
  щ: "sh", ъ: "", ь: "", ы: "i", э: "e", ю: "yu", я: "ya", ў: "o", қ: "q", ғ: "g", ҳ: "h",
};

/** Latin spelling of an Uzbek Cyrillic word; null when the word has no Cyrillic letters. */
export function cyrillicToLatin(word: string): string | null {
  if (!/[Ѐ-ӿ]/.test(word)) return null;
  return [...word].map((ch) => CYR[ch] ?? ch).join("");
}

/** Edit distance with swaps of two neighbouring letters counted as one edit (optimal string alignment). */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** How many typos a word may have: none under 4 letters (too many false hits), 1 up to 7, then 2. */
function allowedTypos(word: string): number {
  return word.length < 4 ? 0 : word.length < 8 ? 1 : 2;
}

/** True when some word of the text starts like `word` with at most the allowed typos ("poyabzl" ~ "poyabzali"). */
function nearlyContains(tokens: string[], word: string): boolean {
  const max = allowedTypos(word);
  if (max === 0) return false;
  return tokens.some((token) => {
    if (Math.abs(token.length - word.length) <= max && editDistance(token, word) <= max) return true;
    // A query word can be the start of a longer word (people stop typing early).
    return token.length > word.length && editDistance(token.slice(0, word.length), word) <= max;
  });
}

export type SearchResult = { stores: StoreSummary[]; approximate: boolean };

/**
 * All words of the query must appear in the store's name, goods (uz+ru) or category names (uz+ru).
 * A Cyrillic word also matches its Latin spelling. If nothing matches exactly, words with small typos
 * are accepted and the result is marked approximate, so the page can say "similar results".
 */
export function searchStores(
  stores: StoreSummary[],
  categories: Category[],
  { q, category, floor, building = "" }: StoreFilters,
): SearchResult {
  const words = normalize(q).split(" ").filter(Boolean);
  const categoryNames = new Map(categories.map((c) => [c.slug, `${c.name.uz} ${c.name.ru}`]));

  const candidates = stores
    .filter((store) => !category || store.categories.includes(category))
    .filter((store) => !building || store.building === building)
    .filter((store) => !floor || String(store.floor) === floor)
    .map((store) => {
      const text = normalize(
        [
          store.name,
          store.product_types.uz,
          store.product_types.ru,
          ...store.categories.map((slug) => categoryNames.get(slug) ?? ""),
        ].join(" "),
      );
      return { store, text, tokens: text.split(/[^\p{L}\p{N}]+/u).filter(Boolean) };
    });
  if (words.length === 0) return { stores: candidates.map((c) => c.store), approximate: false };

  const variants = words.map((w) => [w, cyrillicToLatin(w)].filter((v): v is string => Boolean(v)));
  const exact = candidates.filter((c) => variants.every((vs) => vs.some((v) => c.text.includes(v))));
  if (exact.length > 0) return { stores: exact.map((c) => c.store), approximate: false };

  const near = candidates.filter((c) =>
    variants.every((vs) => vs.some((v) => c.text.includes(v) || nearlyContains(c.tokens, v))),
  );
  return { stores: near.map((c) => c.store), approximate: near.length > 0 };
}

/** The stores only (see searchStores). */
export function filterStores(stores: StoreSummary[], categories: Category[], filters: StoreFilters): StoreSummary[] {
  return searchStores(stores, categories, filters).stores;
}
