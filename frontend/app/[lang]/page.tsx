import Link from "next/link";
import { preload } from "react-dom";

import ErrorNotice from "../../components/ErrorNotice";
import JsonLd from "../../components/JsonLd";
import ActivePromotions from "../../components/ActivePromotions";
import BrandName from "../../components/BrandName";
import Icon, { categoryIcon } from "../../components/Icon";
import SafeImage from "../../components/SafeImage";
import StorePhoto from "../../components/StorePhoto";
import { ApiError, getBanners, getCatalog, getMallInfo, getPromotions, telegramHref, telHref } from "../../lib/api";
import { BOT_USERNAME } from "../../lib/contact";
import { promoPeriods } from "../../lib/dates";
import { HERO } from "../../lib/homeImages";
import { homeStores } from "../../lib/homeStores";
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
  const categoryName = (slug: string) => tr(categories.find((c) => c.slug === slug)?.name ?? { uz: "", ru: "" }, lang);

  return (
    <>
      {mall && <JsonLd data={mallJsonLd(mall, lang, siteUrl(process.env.SITE_URL))} />}
      <section className="hero">
        {/* One photo per screen: <picture> lets the browser download only the file whose media matches.
            Loaded first (fetchPriority): it is the largest thing on the first screen. Source: docs/IMAGES.md. */}
        <picture className="hero-art" aria-hidden="true">
          <source media={HERO.phoneMedia} srcSet={HERO.phone.src} width={HERO.phone.width} height={HERO.phone.height} />
          {/* eslint-disable-next-line @next/next/no-img-element -- files are pre-sized and compressed (docs/IMAGES.md) */}
          <img src={HERO.wide.src} width={HERO.wide.width} height={HERO.wide.height} alt="" fetchPriority="high" />
        </picture>
        <div className="container hero-content">
          <p className="hero-kicker">{t.home.heroKicker}</p>
          <h1>
            <BrandName name={t.siteName} />
          </h1>
          <p className="hero-slogan">{t.home.heroSlogan}</p>
          <p className="hero-text">{t.home.heroText}</p>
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
          {mall && (
            // The three things visitors look for first (TZ: main info in 2–3 taps).
            <ul className="hero-info">
              <li>
                <Icon name="clock" size={22} />
                <span className="visually-hidden">{t.home.visitHours}: </span>
                {tr(mall.working_hours, lang)}
              </li>
              {mall.phone && (
                <li>
                  <a href={telHref(mall.phone)}>
                    <Icon name="phone" size={22} /> {t.home.visitCall}
                  </a>
                </li>
              )}
              <li>
                <a href="#visit">
                  <Icon name="pin" size={22} /> {t.home.visitAddress}
                </a>
              </li>
            </ul>
          )}
        </div>
      </section>

      <section className="category-bar" aria-labelledby="home-categories">
        <div className="titled">
          <h2 id="home-categories">{t.home.categories}</h2>
          <p>{t.home.categoriesText}</p>
        </div>
        <ul>
          {usedCategories.map((c) => (
            <li key={c.slug}>
              <Link href={`/${lang}/stores?category=${c.slug}`}>
                <Icon name={categoryIcon(c.slug)} />
                <span>{tr(c.name, lang)}</span>
                <span className="tile-count">{fill(t.home.storesCount, { count: counts.get(c.slug) ?? 0 })}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/${lang}/stores`} className="category-all">
              <Icon name="grid" />
              <span>{t.home.allStores}</span>
              <span className="tile-count">{fill(t.home.storesCount, { count: stores.length })}</span>
            </Link>
          </li>
        </ul>
      </section>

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

      {/* Side by side on computers. When every promotion has ended the right column goes away in the browser, heading
          too, and the stores take the whole width. */}
      <div className="home-columns">
        <section className="section" aria-labelledby="home-stores">
          <div className="section-head">
            <div className="titled">
              <h2 id="home-stores">{t.home.stores}</h2>
              <p>{t.home.storesText}</p>
            </div>
            <Link href={`/${lang}/stores`}>{t.home.seeAll} →</Link>
          </div>
          <ul className="home-stores">
            {homeStores(stores, usedCategories, 6).map((s) => (
              <li key={s.slug}>
                <Link href={`/${lang}/stores/${s.slug}`}>
                  <StorePhoto name={s.name} url={s.photo_url} />
                  <span className="home-store-name">{s.name}</span>
                  <span className="tile-count">{categoryName(s.categories[0])}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <ActivePromotions
          promotions={promotions}
          periods={promoPeriods(promotions, lang, t.promotions.period)}
          lang={lang}
          t={t.promotions}
          limit={4}
          head={
            <div className="section-head">
              <div className="titled">
                <h2>{t.home.currentPromotions}</h2>
                <p>{t.home.promotionsText}</p>
              </div>
              <Link href={`/${lang}/promotions`}>{t.home.allPromotions} →</Link>
            </div>
          }
        />
      </div>

      <section className="section home-services" aria-labelledby="home-services">
        <div className="titled">
          <h2 id="home-services">{t.home.services}</h2>
          <p>{t.home.servicesText}</p>
        </div>
        {/* Only what the portal really has: no delivery or parking claims (docs/decisions.md 2026-12-28). */}
        <ul>
          <li>
            <Link href={`/${lang}/map`}>
              <Icon name="pin" size={32} />
              <span>
                <strong>{t.nav.map}</strong>
                <span>{t.home.mapText}</span>
              </span>
            </Link>
          </li>
          <li>
            <Link href={`/${lang}/3d`}>
              <Icon name="cube" size={32} />
              <span>
                <strong>{t.home.demo3d}</strong>
                <span>{t.home.demo3dText}</span>
              </span>
            </Link>
          </li>
          <li>
            <a href={telegramHref(BOT_USERNAME)} target="_blank" rel="noopener noreferrer">
              <Icon name="send" size={32} />
              <span>
                <strong>{t.home.bot}</strong>
                <span>{t.home.botText}</span>
              </span>
            </a>
          </li>
        </ul>
      </section>
    </>
  );
}
