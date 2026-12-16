import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Protects PRD M2 (no wrong shop on the map): every demo zone code from the backend seed
// (zone-<floor>-01..08, see backend/catalog/management/commands/seed_demo.py) exists in the plans exactly once.
const dir = join(__dirname, "..", "public", "maps");

describe("floor plans", () => {
  it("has three floors, each with zones 01..08 and nothing else", () => {
    const files = readdirSync(dir).filter((f) => f.endsWith(".svg")).sort();
    expect(files).toEqual(["floor-1.svg", "floor-2.svg", "floor-3.svg"]);
    for (const [i, file] of files.entries()) {
      const svg = readFileSync(join(dir, file), "utf-8");
      const ids = [...svg.matchAll(/<[a-z]+[^>]*\sid="(zone-[^"]+)"/g)].map((m) => m[1]);
      const expected = Array.from({ length: 8 }, (_, n) => `zone-${i + 1}-${String(n + 1).padStart(2, "0")}`);
      expect(ids).toEqual(expected);
      expect(svg).toMatch(/viewBox="0 0 800 520"/);
      expect(svg).not.toMatch(/<script|on[a-z]+=/i); // plans are inserted into the page as HTML
    }
  });
});
