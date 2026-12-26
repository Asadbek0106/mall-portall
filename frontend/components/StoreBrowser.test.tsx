import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Category, StoreSummary } from "../lib/api";
import { getDictionary } from "../lib/i18n";
import StoreBrowser from "./StoreBrowser";

let url = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => {} }),
  usePathname: () => "/uz/stores",
  useSearchParams: () => new URLSearchParams(url),
}));

// The same shape as the mall: 5 categories x 12 stores, spread over 4 blocks and 3 floors.
const SLUGS = ["kiyim", "poyabzal", "kosmetika", "elektronika", "kafe"];
const categories: Category[] = SLUGS.map((slug) => ({ slug, name: { uz: slug, ru: slug } }));
const buildings = ["A", "B", "C", "D"].map((code) => ({ code, name: { uz: `Blok ${code}`, ru: `Корпус ${code}` } }));
const floors = [1, 2, 3].map((n) => ({ number: n, name: { uz: `${n}-qavat`, ru: `${n}-й этаж` } }));
const stores: StoreSummary[] = Array.from({ length: 60 }, (_, i) => ({
  slug: `store-${i}`,
  name: `Store ${i}`,
  categories: [SLUGS[i % 5]],
  building: buildings[i % 4].code,
  floor: (i % 3) + 1,
  zone: null,
  product_types: { uz: "", ru: "" },
  working_hours: { uz: "Har kuni 10:00–22:00", ru: "" },
  phone: "",
  telegram: "",
  photo_url: "",
}));

function render(query: string, blocks = buildings) {
  url = query;
  return renderToString(
    <StoreBrowser lang="uz" t={getDictionary("uz").stores} stores={stores} categories={categories} floors={floors} buildings={blocks} />,
  );
}
const shown = (html: string) => html.split('class="store-item"').length - 1;
const pressed = (html: string) => [...html.matchAll(/<button[^>]*aria-pressed="true"[^>]*>([^<]*)</g)].map((m) => m[1]);

beforeEach(() => {
  url = "";
});

// Protects the store list: "all categories" once showed 0 stores, because the list waited for a filter.
describe("StoreBrowser", () => {
  it("shows all 60 stores without any filter", () => {
    const html = render("");
    expect(shown(html)).toBe(60);
    expect(pressed(html)).toEqual(["Hammasi", "Hammasi"]); // category and floor
  });

  it.each(SLUGS)("shows the 12 stores of %s and marks its button as pressed", (slug) => {
    const html = render(`category=${slug}`);
    expect(shown(html)).toBe(12);
    expect(pressed(html)).toEqual([slug, "Hammasi"]);
  });

  it("keeps old links to a block working and shows the block as chosen", () => {
    const html = render("building=B");
    expect(shown(html)).toBe(15);
    expect(html).toMatch(/<option[^>]*value="B"[^>]*selected=""/);
  });

  it("ignores a block that does not exist", () => {
    expect(shown(render("building=Z"))).toBe(60);
  });

  it("combines category, floor and block", () => {
    const expected = stores.filter((s) => s.categories[0] === "kafe" && s.floor === 2 && s.building === "B").length;
    expect(expected).toBeGreaterThan(0);
    expect(shown(render("category=kafe&floor=2&building=B"))).toBe(expected);
  });

  it("hides the block filter when the mall has one block", () => {
    expect(render("")).toContain("<select");
    expect(render("", buildings.slice(0, 1))).not.toContain("<select");
  });

  it("puts the open badge only in the browser, so a cached page cannot show an old one", () => {
    expect(render("")).not.toContain("open-badge");
  });
});
