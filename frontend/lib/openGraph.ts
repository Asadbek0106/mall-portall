import type { Metadata } from "next";

import type { Locale } from "./locale";

/** The link preview card (Telegram, Facebook, …): one picture for both languages, made from the hero photo. */
export const OG_IMAGE = { url: "/home/og.jpg", width: 1200, height: 630 } as const;

const OG_LOCALE: Record<Locale, string> = { uz: "uz_UZ", ru: "ru_RU" };

/**
 * Metadata shared by every page of one language. `base` is the site's own address (SITE_URL): link previews need
 * absolute URLs, and metadataBase makes Next.js write them.
 */
export function siteMetadata(
  lang: Locale,
  t: { siteName: string; tagline: string; description: string },
  base: string,
): Metadata {
  const title = `${t.siteName} — ${t.tagline}`;
  const other = lang === "uz" ? "ru" : "uz";
  return {
    metadataBase: new URL(base),
    title: { default: title, template: `%s — ${t.siteName}` },
    description: t.description,
    openGraph: {
      type: "website",
      siteName: t.siteName,
      title,
      description: t.description,
      url: `/${lang}`,
      locale: OG_LOCALE[lang],
      alternateLocale: [OG_LOCALE[other]],
      images: [{ ...OG_IMAGE, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description: t.description, images: [OG_IMAGE.url] },
  };
}
