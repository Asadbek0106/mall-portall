import { describe, expect, it } from "vitest";

import ru from "../messages/ru.json";
import uz from "../messages/uz.json";

// Collect every string value of a messages file.
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("messages", () => {
  it("Uzbek texts use ʻ/ʼ, not the ASCII apostrophe", () => {
    expect(strings(uz).filter((s) => /[A-Za-z]'[A-Za-z]/.test(s))).toEqual([]);
  });

  // One mall with blocks inside (developer, 2026-12-26). The 3D demo keeps its own words (demo3d), so it is skipped.
  it("calls the parts of the mall blocks, not buildings, outside the 3D demo", () => {
    for (const dict of [uz, ru]) {
      const { demo3d: _skip, ...site } = dict;
      expect(strings(site).filter((s) => /bino|корпус|здани/i.test(s))).toEqual([]);
    }
  });

  it("ru has the same home example count as uz", () => {
    expect(ru.home.examples).toHaveLength(uz.home.examples.length);
  });
});
