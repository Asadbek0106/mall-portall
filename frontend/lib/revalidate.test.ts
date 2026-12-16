import { describe, expect, it } from "vitest";

import { clientKey, createLimiter, isAuthorized } from "./revalidate";

// Protects the revalidate endpoint: without the right secret nobody can force page rebuilds.
describe("revalidate secret", () => {
  it("accepts only the exact secret", () => {
    expect(isAuthorized("s3cret-value", "s3cret-value")).toBe(true);
    expect(isAuthorized("s3cret-valuX", "s3cret-value")).toBe(false);
    expect(isAuthorized("s3cret", "s3cret-value")).toBe(false);
  });

  it("refuses everything when no secret is configured or no header is sent", () => {
    expect(isAuthorized(null, "s3cret-value")).toBe(false);
    expect(isAuthorized("", "")).toBe(false);
    expect(isAuthorized("anything", undefined)).toBe(false);
  });
});

describe("rate limiter", () => {
  it("allows the limit per window, then refuses until the window ends", () => {
    const allow = createLimiter(3, 60_000);
    expect([1, 2, 3].map(() => allow("ip", 0))).toEqual([true, true, true]);
    expect(allow("ip", 1_000)).toBe(false);
    expect(allow("other-ip", 1_000)).toBe(true);
    expect(allow("ip", 60_000)).toBe(true);
  });

  it("keys by the first forwarded address", () => {
    expect(clientKey("203.0.113.5, 10.0.0.1")).toBe("203.0.113.5");
    expect(clientKey(null)).toBe("unknown");
  });
});
