import type { MetadataRoute } from "next";

import { getCatalog } from "../lib/api";
import { buildSitemap, siteUrl } from "../lib/sitemap";

// Rebuilt with the pages (ISR); a new store appears within a minute or at once after an admin save.
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let slugs: string[] = [];
  try {
    slugs = (await getCatalog()).stores.map((s) => s.slug);
  } catch {
    // Backend down during the build: list the fixed pages; store pages come back on the next rebuild.
  }
  return buildSitemap(siteUrl(process.env.SITE_URL), slugs, new Date());
}
