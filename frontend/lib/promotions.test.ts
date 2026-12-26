import { describe, expect, it } from "vitest";

import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import type { Promotion } from "./api";
import { activePromotions, daysLeftText, promoDaysLeft } from "./promotions";

// ends_at is the first moment the promotion is over: 31 December 00:00 in Tashkent means "the last day is the 30th".
const ENDS = "2026-12-31T00:00:00+05:00";

describe("promoDaysLeft (Tashkent calendar days, the test machine runs in UTC)", () => {
  it("counts whole days to the last day", () => {
    expect(promoDaysLeft(ENDS, new Date("2026-12-27T10:00:00+05:00"))).toBe(3);
    expect(promoDaysLeft(ENDS, new Date("2026-12-29T23:59:00+05:00"))).toBe(1);
  });
  it("is 0 on the last day, up to its last minute", () => {
    expect(promoDaysLeft(ENDS, new Date("2026-12-30T00:00:00+05:00"))).toBe(0);
    expect(promoDaysLeft(ENDS, new Date("2026-12-30T23:59:59+05:00"))).toBe(0);
  });
  it("is null once the promotion is over", () => {
    expect(promoDaysLeft(ENDS, new Date("2026-12-31T00:00:00+05:00"))).toBeNull();
    expect(promoDaysLeft(ENDS, new Date("2027-01-05T12:00:00+05:00"))).toBeNull();
  });
  it("uses Tashkent's date, not UTC's: 00:30 in Tashkent is still the day before in UTC", () => {
    // 2026-12-26T19:30Z is 27 December 00:30 in Tashkent: 3 days left, not 4.
    expect(promoDaysLeft(ENDS, new Date("2026-12-26T19:30:00Z"))).toBe(3);
  });
  it("is null for a date it cannot read", () => {
    expect(promoDaysLeft("not a date", new Date())).toBeNull();
  });
});

describe("daysLeftText", () => {
  it("shows nothing when more than 7 days are left", () => {
    expect(daysLeftText(8, "uz", uz.promotions)).toBeNull();
    expect(daysLeftText(30, "ru", ru.promotions)).toBeNull();
  });
  it("says 'ends today' on the last day", () => {
    expect(daysLeftText(0, "uz", uz.promotions)).toBe("Bugun tugaydi");
    expect(daysLeftText(0, "ru", ru.promotions)).toBe("Заканчивается сегодня");
  });
  it("counts the days in Uzbek", () => {
    expect(daysLeftText(3, "uz", uz.promotions)).toBe("3 kun qoldi");
    expect(daysLeftText(7, "uz", uz.promotions)).toBe("7 kun qoldi");
  });
  it("uses the right Russian plural form", () => {
    expect(daysLeftText(1, "ru", ru.promotions)).toBe("Остался 1 день");
    expect(daysLeftText(3, "ru", ru.promotions)).toBe("Осталось 3 дня");
    expect(daysLeftText(5, "ru", ru.promotions)).toBe("Осталось 5 дней");
  });
});

function promo(id: number, endsAt: string): Promotion {
  return {
    id,
    title: { uz: `A${id}`, ru: "" },
    conditions: { uz: "", ru: "" },
    starts_at: "2026-12-01T00:00:00+05:00",
    ends_at: endsAt,
    store: null,
    banner_url: "",
  };
}

describe("activePromotions (a cached page must not show a promotion that has ended)", () => {
  const list = [promo(1, "2026-12-27T00:00:00+05:00"), promo(2, ENDS)];
  it("keeps everything before the browser knows the time (server render)", () => {
    expect(activePromotions(list, null)).toEqual(list);
  });
  it("drops the promotions that ended", () => {
    expect(activePromotions(list, new Date("2026-12-28T09:00:00+05:00")).map((p) => p.id)).toEqual([2]);
    expect(activePromotions(list, new Date("2027-01-01T09:00:00+05:00"))).toEqual([]);
  });
});
