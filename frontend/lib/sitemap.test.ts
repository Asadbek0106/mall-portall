import { describe, expect, it } from "vitest";

import { buildSitemap, siteUrl, STATIC_PATHS } from "./sitemap";

// Protects PRD F14: every public page and every store page is listed in both languages.
describe("sitemap", () => {
  const now = new Date("2026-12-16T00:00:00Z");
  const map = buildSitemap("https://mall.example", ["nur", "bahor-kosmetika"], now);
  const urls = map.map((e) => e.url);

  it("lists every fixed page and every store in uz and ru", () => {
    expect(map).toHaveLength((STATIC_PATHS.length + 2) * 2);
    expect(urls).toContain("https://mall.example/uz");
    expect(urls).toContain("https://mall.example/ru/stores/bahor-kosmetika");
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("links each page to its other-language version", () => {
    const entry = map.find((e) => e.url === "https://mall.example/uz/map");
    expect(entry?.alternates?.languages).toEqual({ uz: "https://mall.example/uz/map", ru: "https://mall.example/ru/map" });
  });

  it("leaves out the synthetic 3D demo and API routes", () => {
    expect(urls.some((u) => u.includes("/3d") || u.includes("/api/"))).toBe(false);
  });

  it("uses SITE_URL without a trailing slash, localhost by default", () => {
    expect(siteUrl("https://mall.example/")).toBe("https://mall.example");
    expect(siteUrl(undefined)).toBe("http://localhost:3000");
  });
});
