import { describe, expect, it } from "vitest";

import { centerOn, clampView, panBy, parseViewBox, toViewBox, unitsForPixels, wrapLabel, zoomAt } from "./mapView";

const base = { x: 0, y: 0, w: 800, h: 520 };

describe("viewBox parsing", () => {
  it("reads and writes a viewBox", () => {
    expect(parseViewBox("0 0 800 520")).toEqual(base);
    expect(toViewBox(base)).toBe("0 0 800 520");
    expect(parseViewBox("0 0 0 520")).toBeNull();
    expect(parseViewBox(null)).toBeNull();
  });
});

// Protects TZ "masshtab": zoom works but the plan never disappears off screen.
describe("zoom and pan", () => {
  it("zooms in around a point and keeps that point in place", () => {
    const v = zoomAt(base, 2, 400, 260, base);
    expect(v).toEqual({ x: 200, y: 130, w: 400, h: 260 });
  });

  it("never zooms closer than 4x or further than the whole plan", () => {
    let v = base;
    for (let i = 0; i < 10; i++) v = zoomAt(v, 2, 400, 260, base);
    expect(v.w).toBe(200);
    for (let i = 0; i < 10; i++) v = zoomAt(v, 0.5, 400, 260, base);
    expect(v).toEqual(base);
  });

  it("pans with the finger and stops at the edge of the plan", () => {
    const zoomed = zoomAt(base, 2, 400, 260, base); // 400 x 260 at (200,130)
    expect(panBy(zoomed, 100, 0, 400, base).x).toBe(100); // 100 px = 100 units at this zoom
    expect(panBy(zoomed, 10_000, 10_000, 400, base)).toMatchObject({ x: 0, y: 0 });
  });

  it("centres on a shop without leaving the plan", () => {
    const zoomed = { x: 0, y: 0, w: 400, h: 260 };
    expect(centerOn(zoomed, 700, 400, base)).toEqual({ x: 400, y: 260, w: 400, h: 260 });
    expect(clampView({ x: -50, y: -50, w: 2000, h: 1300 }, base)).toEqual(base);
  });

  it("keeps the pin the same size on screen", () => {
    expect(unitsForPixels(36, base, 400)).toBe(72);
    expect(unitsForPixels(36, { ...base, w: 200 }, 400)).toBe(18);
  });
});

describe("wrapLabel", () => {
  it("breaks long shop names into lines of whole words", () => {
    expect(wrapLabel("Gulchehra Kosmetika", 12)).toEqual(["Gulchehra", "Kosmetika"]);
    expect(wrapLabel("Nur Poyabzal", 14)).toEqual(["Nur Poyabzal"]);
  });
});
