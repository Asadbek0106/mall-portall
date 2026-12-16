import type { MetadataRoute } from "next";

import { siteUrl } from "../lib/sitemap";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl(process.env.SITE_URL);
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
