import { describe, expect, it } from "vitest";

import { countText, newRequest, type Notifications } from "./notifications";

const state = (pending: number, id?: number): Notifications => ({
  pending,
  news: 0,
  latest: id ? { id, store_name: "Bahor Kafe", kind: "promo_new" } : null,
});

describe("newRequest", () => {
  it("reports a request that arrived since the last answer", () => {
    expect(newRequest(state(1, 5), state(2, 6))?.id).toBe(6);
    expect(newRequest(state(0), state(1, 7))?.id).toBe(7);
  });
  it("stays quiet on the first answer, without news and after a decision", () => {
    expect(newRequest(null, state(3, 6))).toBeNull();
    expect(newRequest(state(2, 6), state(2, 6))).toBeNull();
    expect(newRequest(state(2, 6), state(1, 6))).toBeNull(); // an older one was decided
    expect(newRequest(state(2, 6), state(1, 5))).toBeNull(); // the newest was decided
    expect(newRequest(state(1, 6), state(0))).toBeNull();
  });
});

describe("countText", () => {
  it("shows nothing for zero and keeps big numbers short", () => {
    expect([countText(null), countText(0), countText(3), countText(120)]).toEqual(["", "", "3", "99+"]);
  });
});
