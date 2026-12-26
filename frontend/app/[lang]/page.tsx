import Link from "next/link";
import { preload } from "react-dom";

import ErrorNotice from "../../components/ErrorNotice";
import JsonLd from "../../components/JsonLd";
import ActivePromotions from "../../components/ActivePromotions";
import SafeImage from "../../components/SafeImage";
import { ApiError, getBanners, getCatalog, getMallInfo, getPromotions, telegramHref, telHref } from "../../lib/api";
import { promoPeriods } from "../../lib/dates";
import { CATEGORY_SIZES, categoryImage, HERO } from "../../lib/homeImages";
import { fill, getDictionary } from "../../lib/i18n";
import { mallJsonLd } from "../../lib/jsonLd";
import { isLocale, tr } from "../../lib/locale";
import { siteUrl } from "../../lib/sitemap";

// Home: everything a visitor needs is one tap away (PRD F1: search, hours, address, contacts, promotions).
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return null;
  const t = getDictionary(lang);
  // Tell the browser about the hero photo in <head>, before it reaches the <img> and while fonts download.
  // Two preloads with opposite media: each screen fetches exactly one file, the same one <picture> then uses.
  preload(HERO.phone.src, { as: "image", media: HERO.phoneMedia, fetchPriority: "high", type: "image/webp" });
  preload(HERO.wide.src, { as: "image", media: HERO.wideMedia, fetchPriority: "high", type: "image/webp" });

  let data;
  try {
    data = await Promise.all([getCatalog(), getPromotions(), getMallInfo(), getBanners()]);
  } catch (err) {
    if (err instanceof ApiError) return <ErrorNotice t={t} />;
    throw err;
  }
  const [{ stores, categories }, promotions, mall, banners] = data;
  // How many published stores each category has; empty categories are not offered.
  const counts = new Map(categories.map((c) => [c.slug, stores.filter((s) => s.categories.includes(c.slug)).length]));
  const usedCategories = categories.filter((c) => (counts.get(c.slug) ?? 0) > 0);

  return (
    <>
      {mall && <JsonLd data={mallJsonLd(mall, lang, siteUrl(process.env.SITE_URL))} />}
      <section className="hero">
        {/* One photo per screen: <picture> lets the browser download only the file whose media matches.
            Loaded first (fetchPriority): it is the largest thing on the first screen. Sources: docs/IMAGES.md. */}
        <picture className="hero-art" aria-hidden="true">
          <source media={HERO.phoneMedia} srcSet={HERO.phone.src} width={HERO.phone.width} height={HERO.phone.height} />
          {/* eslint-disable-next-line @next/next/no-img-element -- files are pre-sized and compressed (docs/IMAGES.md) */}
          <img src={HERO.wide.src} width={HERO.wide.width} height={HERO.wide.height} alt="" fetchPriority="high" />
        </picture>
        <div className="hero-content">
          <h1>{t.home.heroTitle}</h1>
          <p>{t.home.heroText}</p>
          {/* A plain GET form: works even before JavaScript loads. */}
          <form action={`/${lang}/stores`} method="get" role="search" className="hero-search">
            <label className="visually-hidden" htmlFor="home-q">
              {t.stores.searchLabel}
            </label>
            <input id="home-q" type="search" name="q" placeholder={t.home.searchPlaceholder} />
            <button type="submit" className="button">
              {t.home.searchButton}
            </button>
          </form>
          <p className="hero-examples">
            <span>{t.home.examplesLabel}</span>
            {t.home.examples.map((word) => (
              <Link key={word} href={`/${lang}/stores?q=${encodeURIComponent(word)}`}>
                {word}
              </Link>
            ))}
          </p>
          <p>
            <Link href={`/${lang}/map`} className="hero-map-link">
              <span aria-hidden="true">📍</span> {t.home.openMap}
            </Link>
          </p>
        </div>
      </section>

      {mall && (
        // The three things visitors look for first, right under the hero (TZ: main info in 2–3 taps).
        <ul className="visit-strip">
          <li>
            <span className="visit-strip-label">{t.home.visitHours}</span>
            <span>{tr(mall.working_hours, lang)}</span>
          </li>
          {mall.phone && (
            <li>
              <a href={telHref(mall.phone)} className="visit-strip-call">
                <span aria-hidden="true">📞</span> {t.home.visitCall}
              </a>
            </li>
          )}
          <li>
            <a href="#visit" className="visit-strip-link">
              <span aria-hidden="true">📍</span> {t.home.visitAddress}
            </a>
          </li>
        </ul>
      )}

      {banners.length > 0 && (
        // Banners from the staff panel (Kontent → bannerlar); only the ones showing now come from the API.
        <section className="section" aria-label={t.home.banners}>
          <ul className="home-banners">
            {banners.map((b) => {
              const title = tr(b.title, lang);
              const image = <SafeImage src={b.image_url} alt={title} fallback={title} />;
              const external = b.link_url.startsWith("https://");
              return (
                <li key={b.id}>
                  {!b.link_url ? (
                    image
                  ) : external ? (
                    <a href={b.link_url} target="_blank" rel="noopener noreferrer">
                      {image}
                    </a>
                  ) : (
                    <Link href={b.link_url}>{image}</Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="section">
        <h2>{t.home.categories}</h2>
        <ul className="category-tiles">
          {usedCategories.map((c) => {
            const name = tr(c.name, lang);
            const photo = categoryImage(c.slug);
            return (
              <li key={c.slug}>
                <Link href={`/${lang}/stores?category=${c.slug}`} className="category-card">
                  {/* Warm block with the first letter; the photo covers it. No photo (a new category) or a photo
                      that fails to load: the letter stays, so the card is never empty. */}
                  <span className="category-media" aria-hidden="true">
                    <span className="category-letter">{name.charAt(0)}</span>
                    {photo && <SafeImage src={photo.src} srcSet={photo.srcSet} sizes={CATEGORY_SIZES} alt="" />}
                  </span>
                  <span className="category-text">
                    <span>{name}</span>
                    <span className="tile-count">{fill(t.home.storesCount, { count: counts.get(c.slug) ?? 0 })}</span>
                  </span>
                </Link>
              </li>
            );
          })}
          <li>
            <Link href={`/${lang}/stores`} className="tile-all">
              <span>{t.home.allStores} →</span>
              <span className="tile-count">{fill(t.home.storesCount, { count: stores.length })}</span>
            </Link>
          </li>
        </ul>
      </section>

      {/* Disappears in the browser, heading too, once every promotion has ended on a cached page. */}
      <ActivePromotions
        promotions={promotions}
        periods={promoPeriods(promotions, lang, t.promotions.period)}
        lang={lang}
        t={t.promotions}
        limit={3}
        head={
          <div className="section-head">
            <h2>{t.home.currentPromotions}</h2>
            <Link href={`/${lang}/promotions`}>{t.home.allPromotions} →</Link>
          </div>
        }
      />

      {mall && (
        <section className="section visit" id="visit">
          <h2>{t.home.visit}</h2>
          <dl className="facts">
            <div className="fact">
              <dt>{t.about.address}</dt>
              <dd>{tr(mall.address, lang)}</dd>
            </div>
            <div className="fact">
              <dt>{t.about.hours}</dt>
              <dd>{tr(mall.working_hours, lang)}</dd>
            </div>
            {mall.phone && (
              <div className="fact">
                <dt>{t.about.phone}</dt>
                <dd>
                  <a href={telHref(mall.phone)}>{mall.phone}</a>
                </dd>
              </div>
            )}
            {mall.telegram && (
              <div className="fact">
                <dt>{t.about.telegram}</dt>
                <dd>
                  <a href={telegramHref(mall.telegram)} target="_blank" rel="noopener noreferrer">
                    @{mall.telegram}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </>
  );
}
