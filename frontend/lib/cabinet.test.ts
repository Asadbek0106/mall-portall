import { describe, expect, it } from "vitest";

import { changedOnly, cleanTelegram, cleanText, isAllowed, parsePrice, showDay } from "./cabinet";

describe("isAllowed (what the proxy forwards to Django)", () => {
  it("lets the cabinet's own calls through", () => {
    expect(isAllowed("GET", "")).toBe(true);
    expect(isAllowed("GET", "requests")).toBe(true);
    expect(isAllowed("PATCH", "products/12")).toBe(true);
    expect(isAllowed("POST", "promotions")).toBe(true);
  });
  it("refuses other addresses, tricks and methods", () => {
    for (const path of ["../../admin/users", "products/../store", "products/1/", "products/x", "store?x=1", "products/1\n"]) {
      expect(isAllowed("PATCH", path)).toBe(false);
    }
    expect(isAllowed("DELETE", "products/12")).toBe(false);
    expect(isAllowed("POST", "products/12")).toBe(false);
  });
});

describe("parsePrice", () => {
  it("reads a price with or without spaces", () => {
    expect(parsePrice("45 000")).toBe(45000);
    expect(parsePrice("0")).toBe(0);
  });
  it("tells an empty price from a wrong one", () => {
    expect(parsePrice("  ")).toBeNull();
    for (const bad of ["-5", "12,5", "arzon", "1e5", "2147483648", "99999999999"]) expect(parsePrice(bad)).toBeUndefined();
  });
});

describe("cleanTelegram", () => {
  it("keeps only the username", () => {
    for (const text of ["lola_beauty", "@lola_beauty", " https://t.me/lola_beauty ", "t.me/lola_beauty"]) {
      expect(cleanTelegram(text)).toBe("lola_beauty");
    }
  });
});

describe("changedOnly", () => {
  it("keeps only real changes", () => {
    const saved = { title: "Eski", text: "a\r\nb ", ru: null, price: 5, in_stock: true };
    expect(changedOnly({ title: "Eski", text: cleanText("a\r\nb"), ru: "", price: 5, in_stock: true }, saved)).toEqual({});
    expect(changedOnly({ title: "Yangi", text: "", ru: "", price: null, in_stock: false }, saved)).toEqual({
      title: "Yangi",
      text: "",
      price: null,
      in_stock: false,
    });
  });
});

describe("showDay", () => {
  it("shows the day the way people write it here", () => {
    expect(showDay("2027-01-05")).toBe("05.01.2027");
  });
});
