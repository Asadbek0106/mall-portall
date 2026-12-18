import { describe, expect, it } from "vitest";

import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import { fill } from "./i18n";
import { pickLocale, switchLocalePath } from "./locale";
import { pageCount, pageItems, pageRange } from "./pagination";
import { promotionStatus, toneOf } from "./status";
import { resolveTheme } from "./theme";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" && v ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
}

describe("texts", () => {
  it("uz and ru have the same keys and no empty text", () => {
    expect(keys(ru).sort()).toEqual(keys(uz).sort());
    for (const dict of [uz, ru]) {
      for (const key of keys(dict)) {
        const value = key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], dict);
        expect(String(value).trim(), key).not.toBe("");
      }
    }
  });
  it("placeholders are the same in both languages", () => {
    for (const key of keys(uz)) {
      const get = (d: object) => String(key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], d));
      const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(names(get(ru)), key).toEqual(names(get(uz)));
    }
  });
  it("fill replaces placeholders", () => {
    expect(fill(uz.pagination.range, { from: 1, to: 20, total: 60 })).toBe("1–20 / 60");
  });
});

describe("locale", () => {
  it("picks Russian only for a Russian browser", () => {
    expect(pickLocale("ru-RU,ru;q=0.9")).toBe("ru");
    expect(pickLocale("en-US")).toBe("uz");
    expect(pickLocale(null)).toBe("uz");
  });
  it("switches the language part of the path", () => {
    expect(switchLocalePath("/uz/design-system", "ru")).toBe("/ru/design-system");
  });
});

describe("pagination", () => {
  it("shows all pages when there are few", () => {
    expect(pageItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });
  it("shows first, last, neighbours and gaps", () => {
    expect(pageItems(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
    expect(pageItems(1, 20)).toEqual([1, 2, "gap", 20]);
    expect(pageItems(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]); // a gap of one page shows the page itself
  });
  it("counts the rows on a page", () => {
    expect(pageRange(3, 20, 45)).toEqual({ from: 41, to: 45 });
    expect(pageRange(1, 20, 0)).toEqual({ from: 0, to: 0 });
    expect(pageCount(0, 20)).toBe(1);
    expect(pageCount(41, 20)).toBe(3);
  });
});

describe("status", () => {
  it("waiting moderation is the warning colour, so it is noticed first", () => {
    expect(toneOf("pending")).toBe("warning");
    expect(toneOf("rejected")).toBe("danger");
  });
  it("promotion status follows the dates like the public API", () => {
    const now = new Date("2026-12-18T12:00:00+05:00");
    const p = (starts: string, ends: string, is_published = true) => promotionStatus({ is_published, starts_at: starts, ends_at: ends }, now);
    expect(p("2026-12-01T00:00:00+05:00", "2026-12-31T00:00:00+05:00")).toBe("active");
    expect(p("2026-12-19T00:00:00+05:00", "2026-12-31T00:00:00+05:00")).toBe("upcoming");
    expect(p("2026-12-01T00:00:00+05:00", "2026-12-18T12:00:00+05:00")).toBe("ended"); // ends exactly now
    expect(p("2026-12-01T00:00:00+05:00", "2026-12-31T00:00:00+05:00", false)).toBe("hidden");
  });
});

describe("theme", () => {
  it("a saved choice wins, otherwise the system setting", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
});
