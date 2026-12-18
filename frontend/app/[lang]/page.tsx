import Link from "next/link";

import ErrorNotice from "../../components/ErrorNotice";
import JsonLd from "../../components/JsonLd";
import PromotionCard from "../../components/PromotionCard";
import { ApiError, getBanners, getCatalog, getMallInfo, getPromotions, telegramHref, telHref } from "../../lib/api";
import { fill, getDictionary } from "../../lib/i18n";
import { mallJsonLd } from "../../lib/jsonLd";
import { isLocale, tr } from "../../lib/locale";
import { siteUrl } from "../../lib/sitemap";

// Home: everything a visitor needs is one tap away (PRD F1: search, hours, address, contacts, promotions).
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return null;
  const t = getDictionary(lang);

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
        {/* Placeholder art until the mall sends real photos and the drone video (OPEN_QUESTIONS). */}
        <div className="hero-art" aria-hidden="true" />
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
              // eslint-disable-next-line @next/next/no-img-element
              const image = <img src={b.image_url} alt={title} loading="lazy" />;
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
          {usedCategories.map((c) => (
            <li key={c.slug}>
              <Link href={`/${lang}/stores?category=${c.slug}`}>
                <span>{tr(c.name, lang)}</span>
                <span className="tile-count">{fill(t.home.storesCount, { count: counts.get(c.slug) ?? 0 })}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/${lang}/stores`} className="tile-all">
              <span>{t.home.allStores} →</span>
              <span className="tile-count">{fill(t.home.storesCount, { count: stores.length })}</span>
            </Link>
          </li>
        </ul>
      </section>

      {promotions.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>{t.home.currentPromotions}</h2>
            <Link href={`/${lang}/promotions`}>{t.home.allPromotions} →</Link>
          </div>
          <div className="promo-grid">
            {promotions.slice(0, 3).map((p) => (
              <PromotionCard key={p.id} p={p} lang={lang} t={t.promotions} />
            ))}
          </div>
        </section>
      )}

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
