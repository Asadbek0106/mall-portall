// Home page photos in public/home/ (sources and licence: docs/IMAGES.md).

/** Categories with their own photo. A category the admin adds later gets the plain card. */
const CATEGORY_PHOTOS = new Set(["kiyim", "poyabzal", "kosmetika", "elektronika", "kafe"]);

/**
 * Phone cards are 2 columns (about 165 px wide). The phone slot is given as 160px, so even a 3x screen needs
 * 480 px and takes the 480x360 copy (≤ 30 KB); from 600 px up the slot is 800px, so computers always take the
 * 800x600 file (developer, 2026-12-26).
 */
export const CATEGORY_SIZES = "(max-width: 599px) 160px, 800px";

export function categoryImage(slug: string): { src: string; srcSet: string } | null {
  if (!CATEGORY_PHOTOS.has(slug)) return null;
  return { src: `/home/${slug}.webp`, srcSet: `/home/${slug}-480.webp 480w, /home/${slug}.webp 800w` };
}

/** The hero: a 5:6 crop for phones (≤ 80 KB), the full photo for wider screens (≤ 250 KB). */
export const HERO = {
  phone: { src: "/home/hero-800.webp", width: 800, height: 960 },
  wide: { src: "/home/hero.webp", width: 1920, height: 1294 },
  phoneMedia: "(max-width: 599px)",
  wideMedia: "(min-width: 600px)", // the exact opposite of phoneMedia: one preload matches on every screen
} as const;
