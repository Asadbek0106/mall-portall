// Home page hero photo in public/home/ (source: docs/IMAGES.md).

/** Phones get a crop of the building (it stands under the text), wider screens the full picture (it lies behind it). */
export const HERO = {
  phone: { src: "/home/hero-mall-800.webp", width: 800, height: 700 },
  wide: { src: "/home/hero-mall.webp", width: 1672, height: 941 },
  phoneMedia: "(max-width: 599px)",
  wideMedia: "(min-width: 600px)", // the exact opposite of phoneMedia: one preload matches on every screen
} as const;
