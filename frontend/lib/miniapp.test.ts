import { describe, expect, it } from "vitest";

import { isLocaleValue, isTelegramLaunch, linkTarget, withLanguage } from "./miniapp";

// Protects the Mini App (TZ 4, 6): the site notices it runs in Telegram and behaves like an app there.
describe("isTelegramLaunch", () => {
  it("sees Telegram launch data in the hash", () => {
    expect(isTelegramLaunch("#tgWebAppData=query_id%3D1&tgWebAppVersion=8.0")).toBe(true);
    expect(isTelegramLaunch("#x=1&tgWebAppData=a")).toBe(true);
  });
  it("is false in a normal browser", () => {
    expect(isTelegramLaunch("")).toBe(false);
    expect(isTelegramLaunch("#main")).toBe(false);
    expect(isTelegramLaunch("#notgWebAppData=1")).toBe(false);
  });
});

describe("withLanguage", () => {
  it("switches the language and keeps the rest of the address", () => {
    expect(withLanguage("/uz/map?building=B&floor=3&store=lola-beauty", "ru")).toBe(
      "/ru/map?building=B&floor=3&store=lola-beauty",
    );
    expect(withLanguage("/uz", "ru")).toBe("/ru");
  });
  it("does nothing when the language is already right or missing", () => {
    expect(withLanguage("/ru/map", "ru")).toBeNull();
    expect(withLanguage("/uzbek", "ru")).toBeNull();
    expect(withLanguage("/api/x", "ru")).toBeNull();
  });
  it("accepts only uz and ru from the server", () => {
    expect(isLocaleValue("ru")).toBe(true);
    expect(isLocaleValue("en")).toBe(false);
    expect(isLocaleValue(1)).toBe(false);
  });
});

describe("linkTarget", () => {
  const site = "https://mall.example";
  it("keeps Telegram links in Telegram and opens other sites outside", () => {
    expect(linkTarget("https://t.me/asadbek_demo_b301", site)).toBe("telegram");
    expect(linkTarget("https://maps.example.com/x", site)).toBe("external");
  });
  it("leaves site links and phone links alone", () => {
    expect(linkTarget("/uz/map", site)).toBeNull();
    expect(linkTarget("https://mall.example/ru", site)).toBeNull();
    expect(linkTarget("tel:+998710000000", site)).toBeNull();
  });
});
