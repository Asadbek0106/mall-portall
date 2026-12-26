import { describe, expect, it } from "vitest";

import { GAP, PAD, halfCutSpace } from "./chipRow";

// Where the centres end up for buttons with these text widths.
function centers(texts: number[], gap: number, pad: number): number[] {
  let x = 16;
  return texts.map((w) => {
    const center = x + pad + w / 2;
    x += w + 2 * pad + gap;
    return center;
  });
}

// Protects the hint that the category row goes on: one button must be cut in half by the edge of the phone.
describe("halfCutSpace", () => {
  const uz = [66, 38, 62, 73, 77, 31];
  const ru = [25, 59, 46, 77, 91, 37];

  it.each([
    ["uz", uz, 375], ["uz", uz, 360], ["uz", uz, 320], ["uz", uz, 390], ["uz", uz, 412], ["uz", uz, 430],
    ["ru", ru, 375], ["ru", ru, 360], ["ru", ru, 320], ["ru", ru, 390], ["ru", ru, 412], ["ru", ru, 430],
  ] as [string, number[], number][])("%s texts on a %s phone", (_, texts, edge) => {
    const space = halfCutSpace(centers(texts, GAP, PAD), edge);
    expect(space).not.toBeNull();
    const after = centers(texts, space!.gap, space!.pad);
    expect(Math.min(...after.map((c) => Math.abs(c - edge)))).toBeLessThan(0.01);
  });

  it("changes nothing when no button can reach the edge", () => {
    expect(halfCutSpace([40, 90], 900)).toBeNull();
  });
});
