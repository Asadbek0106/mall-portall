import { describe, expect, it } from "vitest";

import { SHOPS } from "./data";
import mall from "./demo-mall.json";
import { buildDemoMall, shopSlug } from "./export";

// "Sayt = 3D" (developer, 2026-12-17): the backend seed reads a copy of demo-mall.json (backend/catalog/demo_mall.json),
// so the store list and the 2D map show the same shops as /3d. This fails when data.ts changed but the export was not re-run.
describe("demo mall export", () => {
  it("demo-mall.json is exactly what data.ts produces", () => {
    expect(mall).toEqual(buildDemoMall());
  });

  it("every shop gets its own URL slug", () => {
    const slugs = SHOPS.map((s) => shopSlug(s.name));
    expect(new Set(slugs).size).toBe(SHOPS.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});
