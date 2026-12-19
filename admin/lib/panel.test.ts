import { describe, expect, it } from "vitest";

import { csrfFromCookie, fieldErrors, query } from "./api";
import { formatValue, fromLocalInput, slugify, toLocalInput } from "./format";
import { activeKey, can, safeNext, visibleNav } from "./nav";

describe("menu by role (only hides; the server checks)", () => {
  // The rights of each role as accounts/roles.py gives them (only the ones the menu looks at).
  const analyst = ["analytics.view_report"];
  const manager = [
    "catalog.view_store", "catalog.view_floor", "catalog.view_category", "bot.view_submission", "bot.change_submission", "bot.view_tenantinvite",
    "promotions.view_promotion", "mallinfo.view_mallinfo", "admin.view_logentry",
  ];
  it("an analyst sees the dashboard and analytics only", () => {
    expect(visibleNav(analyst).map((i) => i.key)).toEqual(["dashboard", "analytics"]);
  });
  it("a content manager sees everything but users and analytics", () => {
    expect(visibleNav(manager).map((i) => i.key)).toEqual([
      "dashboard", "stores", "moderation", "promotions", "floors", "categories", "content", "tenants", "audit",
    ]);
  });
  it("buttons follow single permissions", () => {
    expect(can(manager, "bot.change_submission")).toBe(true);
    expect(can(analyst, "bot.change_submission")).toBe(false);
  });
  it("after login goes only to a path inside the panel", () => {
    expect(safeNext("/uz/stores?q=a", "uz")).toBe("/uz/stores?q=a");
    expect(safeNext("https://evil.example", "uz")).toBe("/uz");
    expect(safeNext("//evil.example", "uz")).toBe("/uz");
    expect(safeNext("/uz/login/otp", "uz")).toBe("/uz");
    expect(safeNext(null, "ru")).toBe("/ru");
  });
  it("finds the active section from the path", () => {
    expect(activeKey("/uz/stores/12")).toBe("stores");
    expect(activeKey("/ru/moderation")).toBe("moderation");
    expect(activeKey("/uz")).toBe("dashboard");
    expect(activeKey("/uz/floors/3")).toBe("floors");
    expect(activeKey("/uz/account")).toBeNull(); // opened from the header, not a sidebar item
  });
});

describe("api helpers", () => {
  it("reads the CSRF token, never the session", () => {
    expect(csrfFromCookie("a=1; csrftoken=abc%3D; admin-theme=dark")).toBe("abc=");
    expect(csrfFromCookie("sessionid=x")).toBe("");
  });
  it("drops empty filters from the query", () => {
    expect(query({ q: "", status: "pending", page: 2, store: null })).toBe("?status=pending&page=2");
    expect(query({})).toBe("");
  });
  it("turns DRF errors into one message per field", () => {
    expect(fieldErrors({ phone: ["Telefon raqami: ..."], non_field_errors: ["x"], detail: "y" })).toEqual({ phone: "Telefon raqami: ...", _: "y" });
  });
});

describe("formatting", () => {
  it("datetime-local works in Tashkent time both ways", () => {
    expect(toLocalInput("2026-12-18T05:00:00Z")).toBe("2026-12-18T10:00");
    expect(fromLocalInput("2026-12-18T10:00")).toBe("2026-12-18T10:00:00+05:00");
    expect(fromLocalInput("")).toBeNull();
  });
  it("shows moderation values in words", () => {
    expect(formatValue(true, "uz", "Ha", "Yoʻq")).toBe("Ha");
    expect(formatValue(null, "uz", "Ha", "Yoʻq")).toBe("—");
    expect(formatValue(125000, "uz", "Ha", "Yoʻq")).toBe("125 000");
  });
  it("makes Latin slugs from Uzbek names", () => {
    expect(slugify("Bahor Beauty")).toBe("bahor-beauty");
    expect(slugify("Oʻgʻil va qiz")).toBe("ogil-va-qiz");
  });
});
