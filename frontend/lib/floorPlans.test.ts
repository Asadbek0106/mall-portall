import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { BUILDINGS, shopsOn } from "./demo3d/data";
import { floorPlanSvg } from "./demo3d/export";

// Protects PRD M2 (no wrong shop on the map): one plan per block and floor, and every shop of that floor in the
// 3D data (= every zone the backend seed creates, backend/catalog/demo_mall.json) is in the plan exactly once.
const dir = join(__dirname, "..", "public", "maps");

describe("floor plans", () => {
  it("has one plan per block and floor, and nothing else", () => {
    const expected = BUILDINGS.flatMap((b) => b.floors.map((f) => `${b.id}-${f}.svg`)).sort();
    expect(readdirSync(dir).filter((f) => f.endsWith(".svg")).sort()).toEqual(expected);
  });

  it("each plan has exactly the zones of its floor, is safe to inline and is up to date", () => {
    for (const b of BUILDINGS) {
      for (const f of b.floors) {
        const svg = readFileSync(join(dir, `${b.id}-${f}.svg`), "utf-8");
        const ids = [...svg.matchAll(/<[a-z]+[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
        expect(ids).toEqual(shopsOn(b.id, f).map((s) => s.id));
        expect(svg).not.toMatch(/<script|on[a-z]+=/i); // plans are inserted into the page as HTML
        // Generated from data.ts: re-run scripts/export-demo-mall.mts after changing the 3D data.
        expect(svg).toBe(floorPlanSvg(b.id, f));
      }
    }
  });

  // Developer, 2026-12-17: the lift, escalator and entrance on the plan are buttons, so each needs a tap area.
  it("every floor has a lift and an escalator, the entrance blocks an entrance, each with a hit area", () => {
    for (const b of BUILDINGS) {
      for (const f of b.floors) {
        const svg = floorPlanSvg(b.id, f);
        const kinds = f === 1 && (b.id === "B" || b.id === "C") ? ["escalator", "lift", "entrance"] : ["escalator", "lift"];
        for (const kind of kinds) {
          const group = svg.match(new RegExp(`<g class="decor-icon ${kind}"[\\s\\S]*?</g>`))?.[0] ?? "";
          expect(group, `${b.id}-${f} ${kind}`).toMatch(/class="hit"[^>]*width="90"[^>]*height="90"/);
        }
        expect(svg.includes("decor-icon entrance")).toBe(kinds.includes("entrance"));
      }
    }
  });
});

describe("readUploadedPlan", () => {
  it("fetches only our own /media/plans/*.svg path, never another address", async () => {
    const { readUploadedPlan } = await import("./floorPlans");
    const calls: string[] = [];
    const old = { fetch: globalThis.fetch, api: process.env.API_URL };
    process.env.API_URL = "http://backend:8000";
    globalThis.fetch = (async (url: string) => {
      calls.push(url);
      return new Response('<svg><rect id="B-2-01"/></svg>');
    }) as typeof fetch;
    try {
      expect(await readUploadedPlan("/media/plans/B-2-46743da9.svg")).toContain("<svg");
      for (const bad of ["https://evil.example/x.svg", "/media/plans/../secret.svg", "/media/stores/a.svg", "//evil/x.svg"]) {
        expect(await readUploadedPlan(bad)).toBeNull();
      }
      expect(calls).toEqual(["http://backend:8000/media/plans/B-2-46743da9.svg"]);
    } finally {
      globalThis.fetch = old.fetch;
      process.env.API_URL = old.api;
    }
  });
});
