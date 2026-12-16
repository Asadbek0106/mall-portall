// Pure builder for sitemap.xml (app/sitemap.ts), kept apart so it is unit-tested without a backend.
import type { MetadataRoute } from "next";

import { LOCALES } from "./locale";

/** Public pages that search engines should list. The 3D concept demo is left out on purpose (synthetic data). */
export const STATIC_PATHS = ["", "/stores", "/map", "/promotions", "/about"];

/** Site address without a trailing slash; SITE_URL is set on the host (e.g. Vercel), localhost otherwise. */
export function siteUrl(env: string | undefined): string {
  return (env || "http://localhost:3000").replace(/\/+$/, "");
}

/** One entry per page and language, each with links to its other-language versions (hreflang). */
export function buildSitemap(base: string, storeSlugs: string[], now: Date): MetadataRoute.Sitemap {
  const paths = [...STATIC_PATHS, ...storeSlugs.map((slug) => `/stores/${encodeURIComponent(slug)}`)];
  return paths.flatMap((path) =>
    LOCALES.map((lang) => ({
      url: `${base}/${lang}${path}`,
      lastModified: now,
      changeFrequency: path.startsWith("/stores/") || path === "/promotions" ? ("daily" as const) : ("weekly" as const),
      priority: path === "" ? 1 : path.startsWith("/stores/") ? 0.6 : 0.8,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${base}/${l}${path}`])) },
    })),
  );
}
