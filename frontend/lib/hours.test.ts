import { describe, expect, it } from "vitest";

import { isOpenNow, parseDailyHours } from "./hours";

const at = (iso: string) => new Date(iso);
const hours = (uz: string, ru = "") => ({ uz, ru });

// Protects the "Ochiq/Yopiq" badge: working hours are free text, so it must be right or not shown at all.
describe("parseDailyHours", () => {
  it("reads one range for every day, in both languages and with any dash", () => {
    expect(parseDailyHours("Har kuni 10:00–22:00")).toEqual({ open: "10:00", close: "22:00" });
    expect(parseDailyHours("Ежедневно 08:00 - 01:00")).toEqual({ open: "08:00", close: "01:00" });
    expect(parseDailyHours("9:00—21:00")).toEqual({ open: "9:00", close: "21:00" });
    expect(parseDailyHours("Har kuni 10:00–24:00")).toEqual({ open: "10:00", close: "00:00" });
  });

  it("gives nothing for text it cannot be sure about", () => {
    for (const text of ["", "Du–Ju 10:00–22:00", "10:00–22:00, yakshanba dam olish", "10:00–14:00, 15:00–22:00", "25:00–26:00", "10 dan 22 gacha"]) {
      expect(parseDailyHours(text), text).toBeNull();
    }
  });
});

describe("isOpenNow", () => {
  const cafe = hours("Har kuni 08:00–01:00", "Ежедневно 08:00–01:00");

  it("counts in Tashkent time (UTC+5), also after midnight", () => {
    expect(isOpenNow(cafe, at("2026-12-26T19:30:00Z"))).toBe(true); // 00:30
    expect(isOpenNow(cafe, at("2026-12-26T19:59:00Z"))).toBe(true); // 00:59
    expect(isOpenNow(cafe, at("2026-12-26T20:00:00Z"))).toBe(false); // 01:00
    expect(isOpenNow(cafe, at("2026-12-26T02:59:00Z"))).toBe(false); // 07:59
    expect(isOpenNow(cafe, at("2026-12-26T03:00:00Z"))).toBe(true); // 08:00
  });

  it("closes at the closing minute on a normal day", () => {
    const shop = hours("Har kuni 10:00–22:00");
    expect(isOpenNow(shop, at("2026-12-26T16:59:00Z"))).toBe(true); // 21:59
    expect(isOpenNow(shop, at("2026-12-26T17:00:00Z"))).toBe(false); // 22:00
  });

  it("uses the Russian text only when the Uzbek one is empty, and gives nothing when hours are unclear", () => {
    expect(isOpenNow(hours("", "Ежедневно 10:00–22:00"), at("2026-12-26T10:00:00Z"))).toBe(true);
    expect(isOpenNow(hours("Du–Ju 10:00–22:00", "Ежедневно 10:00–22:00"), at("2026-12-26T10:00:00Z"))).toBeNull();
    expect(isOpenNow(hours("", ""), at("2026-12-26T10:00:00Z"))).toBeNull();
  });
});
