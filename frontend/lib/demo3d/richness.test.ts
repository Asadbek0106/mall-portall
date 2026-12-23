import { describe, expect, it } from "vitest";

import { BUILDING_D, BUILDING_W, CORRIDOR_D, SHOPS } from "./data";
import { approach, mix, otherTime, PALETTES } from "./daynight";
import { corridorPieces, doorPoint, DOORWAY_DEPTH, shopInterior } from "./interior";
import { initialQuality, isSoftwareRenderer, lowerQuality, qualitySettings, type Quality } from "./quality";
import { SHOP_H } from "./scene";
import { makeTextureData, rng, type TextureKind } from "./texture-data";

describe("shop interiors", () => {
  // A piece outside its shop would show up inside the neighbour or in the corridor: a "wrong shop" look.
  it("keeps every piece inside its own shop and below the ceiling", () => {
    for (const shop of SHOPS) {
      const { w, d } = shop.rect;
      for (const p of shopInterior(shop)) {
        expect(Math.abs(p.p[0]) + p.s[0] / 2, `${shop.id} x`).toBeLessThanOrEqual(w / 2 + 1e-6);
        expect(Math.abs(p.p[2]) + p.s[2] / 2, `${shop.id} z`).toBeLessThanOrEqual(d / 2 + 1e-6);
        expect(p.p[1] - p.s[1] / 2, `${shop.id} floor`).toBeGreaterThanOrEqual(-1e-6);
        expect(p.p[1] + p.s[1] / 2, `${shop.id} ceiling`).toBeLessThanOrEqual(SHOP_H);
      }
    }
  });

  it("keeps the doorway next to the corridor free", () => {
    for (const shop of SHOPS) {
      const sgn = shop.rect.z < 0 ? -1 : 1;
      for (const p of shopInterior(shop)) {
        // Distance of the piece's nearest edge from the corridor side wall.
        const fromCorridor = sgn * p.p[2] - p.s[2] / 2 + shop.rect.d / 2;
        expect(fromCorridor, `${shop.id} blocks the doorway`).toBeGreaterThanOrEqual(DOORWAY_DEPTH - 1e-6);
      }
    }
  });

  it("is the same every time and has a sensible number of pieces", () => {
    for (const shop of SHOPS) {
      const a = shopInterior(shop);
      expect(shopInterior(shop)).toEqual(a);
      expect(a.length).toBeGreaterThanOrEqual(8);
      expect(a.length).toBeLessThanOrEqual(90);
    }
  });

  it("gives different categories different furniture", () => {
    const byCategory = new Map<string, string>();
    for (const shop of SHOPS) {
      if (!byCategory.has(shop.category)) byCategory.set(shop.category, JSON.stringify(shopInterior(shop).map((p) => p.shape + p.color)));
    }
    expect(new Set(byCategory.values()).size).toBe(byCategory.size);
  });

  it("puts the corridor furniture inside the corridor", () => {
    for (const p of corridorPieces()) {
      expect(Math.abs(p.p[0]) + p.s[0] / 2).toBeLessThanOrEqual(BUILDING_W / 2);
      expect(Math.abs(p.p[2]) + p.s[2] / 2).toBeLessThanOrEqual(CORRIDOR_D / 2 + 1e-6);
    }
  });

  it("finds the door of every shop on the corridor edge of its row", () => {
    for (const shop of SHOPS) {
      const door = doorPoint(shop);
      expect(Math.abs(door.z)).toBeCloseTo(CORRIDOR_D / 2, 6);
      expect(Math.abs(door.z)).toBeLessThan(BUILDING_D / 2);
      expect(door.x).toBe(shop.rect.x);
    }
  });
});

describe("day and night", () => {
  it("has the same fields in both looks, with windows glowing at night only", () => {
    expect(Object.keys(PALETTES.night).sort()).toEqual(Object.keys(PALETTES.day).sort());
    expect(PALETTES.night.glow).toBeGreaterThan(PALETTES.day.glow);
    expect(PALETTES.night.stars).toBeGreaterThan(PALETTES.day.stars);
    expect(PALETTES.day.sunIntensity).toBeGreaterThan(PALETTES.night.sunIntensity);
  });

  it("toggles back and forth", () => {
    expect(otherTime("day")).toBe("night");
    expect(otherTime(otherTime("day"))).toBe("day");
  });

  it("fades without overshooting and without a jump after a long pause", () => {
    expect(approach(0, 1, 2, 0.1)).toBeCloseTo(0.2, 6);
    expect(approach(0.95, 1, 2, 0.1)).toBe(1);
    expect(approach(1, 0, 2, 0.1)).toBeCloseTo(0.8, 6);
    // A tab that slept for 5 s must not jump straight to the end.
    expect(approach(0, 1, 2, 5)).toBeCloseTo(0.2, 6);
    expect(mix(2, 4, 0.5)).toBe(3);
  });
});

describe("quality tiers", () => {
  const strong = { deviceMemory: 8, cores: 12, coarsePointer: false, width: 1440 };

  it("gives strong desktops the full scene and weak phones the plain one", () => {
    expect(initialQuality(strong)).toBe("high");
    expect(initialQuality({ deviceMemory: 2, cores: 4, coarsePointer: true, width: 360 })).toBe("low");
    expect(initialQuality({ deviceMemory: 4, cores: 8, coarsePointer: true, width: 390 })).toBe("medium");
    expect(initialQuality({ ...strong, cores: 4 })).toBe("medium");
  });

  it("copes with browsers that hide the hardware hints", () => {
    expect(initialQuality({ coarsePointer: false, width: 1280 })).toBe("medium");
  });

  it("steps down one tier at a time and then asks for the list", () => {
    const seen: (Quality | null)[] = [];
    let q: Quality | null = "high";
    while (q) {
      seen.push(q);
      q = lowerQuality(q);
    }
    expect(seen).toEqual(["high", "medium", "low"]);
    expect(lowerQuality("low")).toBeNull();
  });

  it("recognises drawing without a graphics card, and only that", () => {
    expect(isSoftwareRenderer("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)")).toBe(true);
    expect(isSoftwareRenderer("llvmpipe (LLVM 15.0.7, 256 bits)")).toBe(true);
    expect(isSoftwareRenderer("ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)")).toBe(true);
    for (const real of ["ANGLE (Intel, Intel(R) UHD Graphics (0x0000A721) Direct3D11 vs_5_0 ps_5_0, D3D11)", "Adreno (TM) 610", "Mali-G57 MC2", "Apple GPU", "WebKit WebGL", ""])
      expect(isSoftwareRenderer(real)).toBe(false);
  });

  it("only gets cheaper going down", () => {
    const h = qualitySettings("high");
    const m = qualitySettings("medium");
    const l = qualitySettings("low");
    expect(h.walkers).toBeGreaterThan(m.walkers);
    expect(m.walkers).toBeGreaterThan(l.walkers);
    expect(l.shadows).toBe(false);
    expect(h.shadowMapSize).toBeGreaterThan(m.shadowMapSize);
    expect(l.maxDpr).toBeLessThanOrEqual(m.maxDpr);
  });
});

describe("procedural textures", () => {
  const kinds: TextureKind[] = ["asphalt", "paving", "grass", "stone", "tile"];

  it("makes the same bytes every time, fully opaque, with some variation", () => {
    for (const kind of kinds) {
      const a = makeTextureData(kind, 64);
      const b = makeTextureData(kind, 64);
      expect(Buffer.from(a.data).equals(Buffer.from(b.data))).toBe(true);
      expect(a.data.length).toBe(64 * 64 * 4);
      for (let i = 3; i < a.data.length; i += 4) expect(a.data[i]).toBe(255);
      expect(new Set(a.data).size).toBeGreaterThan(20);
    }
  });

  it("looks different for each kind", () => {
    const sums = kinds.map((k) => makeTextureData(k, 64).data.reduce((s, v) => s + v, 0));
    expect(new Set(sums).size).toBe(kinds.length);
  });

  it("has a seeded random generator in [0, 1)", () => {
    const r = rng(1);
    const first = [r(), r(), r()];
    const again = rng(1);
    expect([again(), again(), again()]).toEqual(first);
    for (const v of first) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
