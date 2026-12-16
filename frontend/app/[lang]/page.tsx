import Link from "next/link";

import ErrorNotice from "../../components/ErrorNotice";
import PromotionCard from "../../components/PromotionCard";
import { ApiError, getCategories, getMallInfo, getPromotions, telegramHref, telHref } from "../../lib/api";
import { getDictionary } from "../../lib/i18n";
import { isLocale, tr } from "../../lib/locale";

// Home: everything a visitor needs is one tap away (PRD F1: search, hours, address, contacts, promotions).
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return null;
  const t = getDictionary(lang);

  let data;
  try {
    data = await Promise.all([getCategories(), getPromotions(), getMallInfo()]);
  } catch (err) {
    if (err instanceof ApiError) return <ErrorNotice t={t} />;
    throw err;
  }
  const [categories, promotions, mall] = data;

  return (
    <>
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
            <input id="home-q" type="search" name="q" placeholder={t.stores.searchPlaceholder} />
            <button type="submit" className="button">
              {t.home.searchButton}
            </button>
          </form>
          <p>
            <Link href={`/${lang}/map`} className="hero-map-link">
              📍 {t.home.openMap}
            </Link>
          </p>
        </div>
      </section>

      <section className="section">
        <h2>{t.home.categories}</h2>
        <ul className="category-tiles">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/${lang}/stores?category=${c.slug}`}>{tr(c.name, lang)}</Link>
            </li>
          ))}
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
        <section className="section visit">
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
