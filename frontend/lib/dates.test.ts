import { describe, expect, it } from "vitest";

import { formatDay, formatLastDay, promoPeriods } from "./dates";

// The live bug of 2026-12-22: a promotion from 21.12.2026 to 01.01.2027 was shown as starting on the 20th.
describe("promotion days (the test machine runs in UTC, like Vercel)", () => {
  it("shows the first day in Tashkent time", () => {
    expect(formatDay("2026-12-21T00:00:00+05:00", "ru")).toBe("21 декабря");
    expect(formatDay("2026-12-21T00:00:00+05:00", "uz")).toContain("21");
  });
  it("shows the last day the promotion works, not the midnight after it", () => {
    expect(formatLastDay("2027-01-02T00:00:00+05:00", "ru")).toBe("1 января");
    expect(formatLastDay("2027-01-01T11:30:28+05:00", "ru")).toBe("1 января");
  });
});

describe("promoPeriods (made on the server, the browser has no Uzbek month names)", () => {
  it("gives each promotion its period text by id", () => {
    const list = [{ id: 7, starts_at: "2026-12-18T00:00:00+05:00", ends_at: "2026-12-30T00:00:00+05:00" }];
    expect(promoPeriods(list, "ru", "{start} – {end}")).toEqual({ 7: "18 декабря – 29 декабря" });
  });
});
