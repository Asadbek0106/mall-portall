import type { MetadataRoute } from "next";

// A staff tool: no search engine should list any page of it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
