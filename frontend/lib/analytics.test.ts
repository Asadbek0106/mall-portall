import { describe, expect, it } from "vitest";

import { channelOf, eventFromData, searchToCount } from "./analytics";

describe("analytics", () => {
  it("knows the Mini App from the session flag", () => {
    expect(channelOf("1")).toBe("miniapp");
    expect(channelOf(null)).toBe("site");
  });

  it("counts a search once, normalised, and not one letter", () => {
    expect(searchToCount("  Kafe   Bar ", "")).toBe("kafe bar");
    expect(searchToCount("kafe bar", "kafe bar")).toBeNull();
    expect(searchToCount("k", "")).toBeNull();
    expect(searchToCount("x".repeat(150), "")).toHaveLength(100);
  });

  it("turns only known link attributes into an event", () => {
    expect(eventFromData({ track: "contact_click", trackStore: "lola-beauty", trackContact: "phone" })).toEqual({
      kind: "contact_click",
      store: "lola-beauty",
      contact: "phone",
    });
    expect(eventFromData({ track: "contact_click", trackStore: "lola-beauty", trackContact: "email" })).toBeNull();
    expect(eventFromData({ track: "anything" })).toBeNull();
  });
});
