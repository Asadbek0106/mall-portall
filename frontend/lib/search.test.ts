import { describe, expect, it } from "vitest";

import type { Category, StoreSummary } from "./api";
import { cyrillicToLatin, editDistance, filterStores, normalize, searchStores } from "./search";

function store(slug: string, name: string, categories: string[], floor: number | null, uz = "", ru = ""): StoreSummary {
  return {
    slug, name, categories, building: null, floor, zone: null,
    product_types: { uz, ru }, working_hours: { uz: "", ru: "" },
    phone: "", telegram: "", photo_url: "",
  };
}

const categories: Category[] = [
  { slug: "poyabzal", name: { uz: "Poyabzal", ru: "Обувь" } },
  { slug: "bolalar", name: { uz: "Bolalar kiyimi", ru: "Детская одежда" } },
];
const stores = [
  store("nur", "Nur Poyabzal", ["poyabzal"], 1, "Erkaklar va ayollar poyabzali", "Мужская и женская обувь"),
  store("kichik", "Kichik Dunyo", ["bolalar"], 2, "Bolalar kiyimi va o'yinchoqlar", "Детская одежда и игрушки"),
  store("oq", "Oq Qadam", ["poyabzal", "bolalar"], 1, "Sport va bolalar poyabzali", "Спортивная и детская обувь"),
  store("nozone", "No Zone", [], null),
];
const all = { q: "", category: "", floor: "" };
const slugs = (list: StoreSummary[]) => list.map((s) => s.slug);

// Protects PRD M1: people type Uzbek apostrophes in many ways and in any letter case.
describe("normalize", () => {
  it("ignores case, apostrophe variants and extra spaces", () => {
    expect(normalize("  O‘YINCHOQ  ")).toBe("oyinchoq");
    expect(normalize("oʻyinchoq")).toBe(normalize("o'yinchoq"));
    expect(normalize("o`yinchoq")).toBe(normalize("o’yinchoq"));
    expect(normalize("Детская   ОДЕЖДА")).toBe("детская одежда");
  });
});

describe("filterStores", () => {
  it("returns every store when there are no filters", () => {
    expect(filterStores(stores, categories, all)).toHaveLength(4);
  });

  it("finds by store name in any case", () => {
    expect(slugs(filterStores(stores, categories, { ...all, q: "nur" }))).toEqual(["nur"]);
  });

  it("finds by goods in Uzbek with a different apostrophe", () => {
    expect(slugs(filterStores(stores, categories, { ...all, q: "oʻyinchoq" }))).toEqual(["kichik"]);
  });

  it("finds by goods and category names in Russian", () => {
    expect(slugs(filterStores(stores, categories, { ...all, q: "обувь" }))).toEqual(["nur", "oq"]);
  });

  it("needs every word of the query", () => {
    expect(slugs(filterStores(stores, categories, { ...all, q: "sport bolalar" }))).toEqual(["oq"]);
  });

  it("filters by category", () => {
    expect(slugs(filterStores(stores, categories, { ...all, category: "bolalar" }))).toEqual(["kichik", "oq"]);
  });

  it("filters by floor, and a store without a floor is not on any floor", () => {
    expect(slugs(filterStores(stores, categories, { ...all, floor: "1" }))).toEqual(["nur", "oq"]);
  });

  it("combines query, category and floor", () => {
    const result = filterStores(stores, categories, { q: "poyabzal", category: "bolalar", floor: "1" });
    expect(slugs(result)).toEqual(["oq"]);
  });

  it("returns nothing for an unknown word", () => {
    expect(filterStores(stores, categories, { ...all, q: "televizor" })).toEqual([]);
  });
});

// Protects PRD U2: a part of the name or a small typo still finds the store; wrong stores are not mixed in.
describe("typos and Cyrillic", () => {
  it("counts a swap of two letters as one edit", () => {
    expect(editDistance("poyabzal", "poyabzal")).toBe(0);
    expect(editDistance("poaybzal", "poyabzal")).toBe(1);
    expect(editDistance("kosmetka", "kosmetika")).toBe(1);
  });

  it("finds a store with one typo and marks the result approximate", () => {
    const r = searchStores(stores, categories, { ...all, q: "poyabzl" });
    expect(slugs(r.stores)).toEqual(["nur", "oq"]);
    expect(r.approximate).toBe(true);
  });

  it("prefers exact matches: no approximate results when an exact one exists", () => {
    const r = searchStores(stores, categories, { ...all, q: "kichik" });
    expect(slugs(r.stores)).toEqual(["kichik"]);
    expect(r.approximate).toBe(false);
  });

  it("allows no typos in short words, so they do not match everything", () => {
    expect(filterStores(stores, categories, { ...all, q: "nar" })).toEqual([]);
  });

  it("finds Latin text from an Uzbek Cyrillic query", () => {
    expect(cyrillicToLatin("пойабзал")).toBe("poyabzal");
    expect(cyrillicToLatin("nur")).toBeNull();
    expect(slugs(filterStores(stores, categories, { ...all, q: "ўйинчоқ" }))).toEqual(["kichik"]);
    expect(slugs(filterStores(stores, categories, { ...all, q: "нур" }))).toEqual(["nur"]);
  });

  it("keeps the category and floor filters with typos", () => {
    expect(slugs(filterStores(stores, categories, { q: "poyabzl", category: "", floor: "2" }))).toEqual([]);
  });
});

describe("building filter", () => {
  it("keeps only the stores of the chosen block", () => {
    const inB = { ...store("lola", "Lola Beauty", ["kosmetika"], 2), building: "B" };
    const inC = { ...store("samo", "Samo Tech", ["elektronika"], 2), building: "C" };
    expect(slugs(filterStores([inB, inC], categories, { ...all, building: "C" }))).toEqual(["samo"]);
    expect(slugs(filterStores([inB, inC], categories, { ...all, building: "B", floor: "2" }))).toEqual(["lola"]);
  });
});

