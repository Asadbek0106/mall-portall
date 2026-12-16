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

  it("ru has the same home example count as uz", () => {
    expect(ru.home.examples).toHaveLength(uz.home.examples.length);
  });
});
