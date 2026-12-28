# Home page images

## In use since 2026-12-28

| File | Size (px) | Bytes | Limit | Where |
|---|---|---|---|---|
| `hero-mall.webp` | 1672×941 | 183 748 | 200 KB | hero, screens ≥ 600 px |
| `hero-mall-800.webp` | 800×700 (crop 780,90–1672,870) | 89 854 | 90 KB | hero, phones |
| `og.jpg` | 1200×630 | 105 786 | 110 KB | link previews, both languages: the same building, logo and "Asadbek Mall" (Montserrat Bold) drawn into the picture (2026-12-29) |

Source: a picture the developer gave on 2026-12-28 for this page. Its texts and logo on the left were removed (the site
writes them itself, in uz and ru); the building, its sign and the people were not changed. The developer made
it with ChatGPT (developer, 2026-12-29). OpenAI's terms on using such pictures were not read for this project:
check them before a real client's launch (OPEN_QUESTIONS #64).

The photos below are no longer shown on the site (`og.jpg` in these lists is the old one, replaced on 2026-12-29). The files are still in `public/home/`; delete
them after the developer's OK.

## Before 2026-12-28

Photos chosen by the developer (2026-12-26), all from Unsplash under the
[Unsplash License](https://unsplash.com/license): free to use, no permission or credit required (credit given
here anyway). Downloaded once, then cropped and compressed with Pillow (already a backend dependency); the site
serves only these files from `frontend/public/home/`, never Unsplash links.

| File(s) | Author | Unsplash page |
|---|---|---|
| `hero.webp`, `hero-800.webp`, `og.jpg` | Declan Sun | https://unsplash.com/photos/brightly-lit-modern-shopping-mall-with-multiple-escalators-BV5-REqa3R8 |
| `kiyim.webp`, `kiyim-480.webp` | Perry Merrity II | https://unsplash.com/photos/blue-denim-jeans-on-brown-textile-gPrJi5R4RAk |
| `poyabzal.webp`, `poyabzal-480.webp` | Nguyễn Duy Hưng | https://unsplash.com/photos/various-athletic-shoes-displayed-on-illuminated-shelves-JIVDJ5xZrWA |
| `kosmetika.webp`, `kosmetika-480.webp` | Alexandra Tran | https://unsplash.com/photos/a-table-topped-with-lots-of-different-types-of-cosmetics-vOJDvdBYYzQ |
| `elektronika.webp`, `elektronika-480.webp` | Alex Ghizila | https://unsplash.com/photos/a-laptop-computer-with-headphones-and-a-mouse-vUjJztdX4H0 |
| `kafe.webp`, `kafe-480.webp` | Jacob Baltierra | https://unsplash.com/photos/a-restaurant-with-a-long-counter-and-wooden-chairs-eGa-akClgIw |

## Sizes

| File | Size (px) | Bytes | Limit | Where |
|---|---|---|---|---|
| `hero.webp` | 1920×1294 | 232 510 | 250 KB | hero, screens ≥ 600 px |
| `hero-800.webp` | 800×960 (5:6 crop, escalator centred) | 78 820 | 80 KB | hero, phones |
| `kiyim.webp` / `-480` | 800×600 / 480×360 | 47 598 / 22 790 | 80 / 30 KB | category card |
| `poyabzal.webp` / `-480` | 800×600 / 480×360 | 54 134 / 24 356 | 80 / 30 KB | category card |
| `kosmetika.webp` / `-480` | 800×600 / 480×360 | 74 286 / 29 094 | 80 / 30 KB | category card |
| `elektronika.webp` / `-480` | 800×600 / 480×360 | 14 338 / 7 278 | 80 / 30 KB | category card |
| `kafe.webp` / `-480` | 800×600 / 480×360 | 52 458 / 24 858 | 80 / 30 KB | category card |
| `og.jpg` | 1200×630 | 103 818 | — | link previews (Open Graph), both languages |

KB here means 1000 bytes. WebP quality was lowered step by step from 82 until the file fit its limit; EXIF data
is removed. The shades on top (dark brown on the hero, light warm on the categories) are CSS, not baked in;
only `og.jpg` has its shade and text in the picture (Lora SemiBold, "Asadbek" and
"Savdo markazi · Торговый центр"), because link previews do not run CSS.

## Brand marks visible in the photos

Kept for the demo (developer, 2026-12-26). Replace these photos before a real client's launch.

| File | What can be read |
|---|---|
| `hero.webp`, `og.jpg` | "ARKET" shop front on the left, "STAR JEWELRY" on the right, smaller shop signs (the phone crop `hero-800.webp` cuts most of them) |
| `poyabzal` | "miu miu" on a sneaker, "kodkod" on the shoes on the right |
| `kosmetika` | "essie" on the nail polish, "OSD BEAUTY", "prana brush", a partly visible bottle label |
| `elektronika` | "hp" logo on the laptop, "BANG & OLUFSEN" above the keyboard, "JBL" on the headphones |
| `kiyim` | "FLEA" printed on a hanger |
| `kafe` | none readable |

## Redoing the files

Keep the originals out of the repository. Crop and compress them again with the same limits; for the hero keep the
escalator in the middle, because both hero files use `object-position: 50% 50%`.
