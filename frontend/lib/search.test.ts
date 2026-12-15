import { describe, expect, it } from "vitest";

import type { Category, StoreSummary } from "./api";
import { filterStores, normalize } from "./search";

function store(slug: string, name: string, categories: string[], floor: number | null, uz = "", ru = ""): StoreSummary {
  return {
    slug, name, categories, floor, zone: null,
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
