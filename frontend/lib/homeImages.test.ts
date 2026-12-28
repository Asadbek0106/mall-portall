import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { HERO } from "./homeImages";

describe("hero photo", () => {
  it("has both files in public/", () => {
    for (const { src } of [HERO.phone, HERO.wide]) expect(existsSync(join(__dirname, "..", "public", src)), src).toBe(true);
  });
  it("gives every screen exactly one file: the two media queries meet without a gap or an overlap", () => {
    const max = Number(HERO.phoneMedia.match(/max-width: (\d+)px/)![1]);
    const min = Number(HERO.wideMedia.match(/min-width: (\d+)px/)![1]);
    expect(min).toBe(max + 1);
  });
});
