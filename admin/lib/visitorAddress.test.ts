import { describe, expect, it } from "vitest";

import { ADDRESS_HEADER, SECRET_HEADER, withVisitorAddress } from "./visitorAddress";

describe("withVisitorAddress", () => {
  it("sends the visitor's address together with the secret and keeps the other headers", () => {
    const out = withVisitorAddress(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1", cookie: "a=1" }), "s3cret");
    expect(out.get(ADDRESS_HEADER)).toBe("203.0.113.7");
    expect(out.get(SECRET_HEADER)).toBe("s3cret");
    expect(out.get("cookie")).toBe("a=1");
  });

  it("replaces what the caller wrote", () => {
    const fake = { "x-forwarded-for": "203.0.113.7", [ADDRESS_HEADER]: "198.51.100.1", [SECRET_HEADER]: "guess" };
    const out = withVisitorAddress(new Headers(fake), "s3cret");
    expect(out.get(ADDRESS_HEADER)).toBe("203.0.113.7");
    expect(out.get(SECRET_HEADER)).toBe("s3cret");
  });

  it("sends neither header without a secret or an address", () => {
    for (const out of [
      withVisitorAddress(new Headers({ "x-forwarded-for": "203.0.113.7", [ADDRESS_HEADER]: "198.51.100.1" }), undefined),
      withVisitorAddress(new Headers({ [ADDRESS_HEADER]: "198.51.100.1" }), "s3cret"),
    ]) {
      expect(out.has(ADDRESS_HEADER)).toBe(false);
      expect(out.has(SECRET_HEADER)).toBe(false);
    }
  });
});
