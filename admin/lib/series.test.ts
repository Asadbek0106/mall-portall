import { describe, expect, it } from "vitest";

import { fillBuckets, niceTicks, tashkentDay } from "./series";

describe("analytics series", () => {
  it("reads buckets in Tashkent time", () => {
    expect(tashkentDay("2026-12-17T19:00:00Z")).toBe("2026-12-18"); // 00:00 in Tashkent
    expect(tashkentDay("2026-12-18T00:00:00+05:00")).toBe("2026-12-18");
  });
  it("fills empty days with 0, oldest first", () => {
    const rows = [
      { bucket: "2026-12-18T00:00:00+05:00", searches: 4 },
      { bucket: "2026-12-06T00:00:00+05:00", searches: 2 },
    ];
    const points = fillBuckets(rows, "2026-12-05T00:00:00+05:00", "day", (r) => r.searches);
    expect(points).toHaveLength(14);
    expect(points[0]).toEqual({ day: "2026-12-05", value: 0 });
    expect(points[1]).toEqual({ day: "2026-12-06", value: 2 });
    expect(points[13]).toEqual({ day: "2026-12-18", value: 4 });
  });
  it("steps weeks and months", () => {
    expect(fillBuckets([], "2026-09-28T00:00:00+05:00", "week", () => 0)[1].day).toBe("2026-10-05");
    const months = fillBuckets([], "2026-01-01T00:00:00+05:00", "month", () => 0);
    expect(months[11].day).toBe("2026-12-01");
  });
  it("makes clean axis ticks", () => {
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(37)).toEqual([0, 10, 20, 30, 40]);
    expect(niceTicks(3)).toEqual([0, 1, 2, 3]);
  });
});
