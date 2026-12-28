import { describe, expect, it } from "vitest";

import type { Category, StoreSummary } from "./api";
import { homeStores } from "./homeStores";

const cat = (slug: string): Category => ({ slug, name: { uz: slug, ru: slug } });
const store = (slug: string, ...categories: string[]) => ({ slug, categories }) as StoreSummary;
const slugs = (list: StoreSummary[]) => list.map((s) => s.slug);

describe("homeStores", () => {
  const stores = [store("a1", "a"), store("a2", "a"), store("a3", "a"), store("b1", "b"), store("ab", "a", "b")];
  it("takes stores from every category in turn", () => {
    expect(slugs(homeStores(stores, [cat("a"), cat("b")], 3))).toEqual(["a1", "ab", "a2"]);
  });
  it("starts each category one store later, so the first names are not all from the top of the alphabet", () => {
    const more = [store("bahor-a", "a"), store("durdona-a", "a"), store("bahor-b", "b"), store("durdona-b", "b")];
    expect(slugs(homeStores(more, [cat("a"), cat("b")], 2))).toEqual(["bahor-a", "durdona-b"]);
  });
  it("shows a store of two categories once and stops when stores run out", () => {
    expect(slugs(homeStores(stores, [cat("a"), cat("b"), cat("empty")], 20)).sort()).toEqual(["a1", "a2", "a3", "ab", "b1"]);
  });
  it("gives nothing without stores or categories", () => {
    expect(homeStores([], [cat("a")], 6)).toEqual([]);
    expect(homeStores(stores, [], 6)).toEqual([]);
  });
});
