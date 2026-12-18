import Link from "next/link";
import { notFound } from "next/navigation";

import ErrorNotice from "../../../../components/ErrorNotice";
import JsonLd from "../../../../components/JsonLd";
import StorePhoto from "../../../../components/StorePhoto";
import { TrackView } from "../../../../components/Track";
import { ApiError, getCategories, getFloors, getMallInfo, getStore, telegramHref, telHref } from "../../../../lib/api";
import { fill, getDictionary } from "../../../../lib/i18n";
import { storeJsonLd } from "../../../../lib/jsonLd";
import { isLocale, tr } from "../../../../lib/locale";
import { mapHref } from "../../../../lib/place";
import { siteUrl } from "../../../../lib/sitemap";

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  try {
    const store = await getStore(slug);
    return store ? { title: store.name, description: tr(store.product_types, lang) } : {};
  } catch {
    return {};
  }
}

export default async function StorePage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  let data;
  try {
    data = await Promise.all([getStore(slug), getCategories(), getFloors(), getMallInfo()]);
  } catch (err) {
    if (err instanceof ApiError) return <ErrorNotice t={t} />;
    throw err;
  }
  const [store, categories, floors, mall] = data;
  if (!store) notFound(); // unknown or unpublished store

  const categoryNames = store.categories
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter((c) => c !== undefined)
    .map((c) => tr(c.name, lang));
  const floor = floors.find((f) => f.number === store.floor && f.building?.code === store.building);
  const dateFormat = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", { day: "numeric", month: "long" });

  // Empty fields are not shown at all (PRD: no blank labels).
  const facts = [
    { label: t.store.building, value: floor?.building ? tr(floor.building.name, lang) : "" },
    { label: t.store.floor, value: floor ? tr(floor.name, lang) : "" },
    { label: t.store.productTypes, value: tr(store.product_types, lang) },
    { label: t.store.hours, value: tr(store.working_hours, lang) },
  ].filter((f) => f.value);
  const description = tr(store.description, lang);

  return (
    <article className="store-page">
      <JsonLd data={storeJsonLd(store, mall, lang, siteUrl(process.env.SITE_URL))} />
      <p>
        <Link href={`/${lang}/stores`} className="back-link">
          ← {t.store.back}
        </Link>
      </p>
      <div className="store-hero">
        <StorePhoto name={store.name} url={store.photo_url} large />
        <div>
          <TrackView event={{ kind: "store_view", store: store.slug }} lang={lang} />
          <h1 className="page-title">{store.name}</h1>
          {categoryNames.length > 0 && (
            <ul className="chips" aria-label={t.stores.category}>
              {categoryNames.map((name) => (
                <li key={name} className="chip">
                  {name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {store.zone && (
        <p>
          <Link href={mapHref(lang, store)} className="button">
            {t.store.showOnMap}
          </Link>
        </p>
      )}

      <dl className="facts">
        {facts.map((f) => (
          <div key={f.label} className="fact">
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
        {store.phone && (
          <div className="fact">
            <dt>{t.store.phone}</dt>
            <dd>
              <a href={telHref(store.phone)} data-track="contact_click" data-track-store={store.slug} data-track-contact="phone">
                {store.phone}
              </a>
            </dd>
          </div>
        )}
        {store.telegram && (
          <div className="fact">
            <dt>{t.store.telegram}</dt>
            <dd>
              <a
                href={telegramHref(store.telegram)}
                target="_blank"
                rel="noopener noreferrer"
                data-track="contact_click"
                data-track-store={store.slug}
                data-track-contact="telegram"
              >
                @{store.telegram}
              </a>
            </dd>
          </div>
        )}
      </dl>

      {store.photos.length > 1 && (
        <section className="section">
          <h2>{t.store.photos}</h2>
          <ul className="gallery">
            {store.photos.slice(1).map((url) => (
              <li key={url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={fill(t.store.photoAlt, { name: store.name })} loading="lazy" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {description && (
        <section className="section">
          <h2>{t.store.about}</h2>
          <p>{description}</p>
        </section>
      )}

      {store.promotions.length > 0 && (
        <section className="section">
          <h2>{t.store.promotions}</h2>
          <ul className="promo-list">
            {store.promotions.map((p) => (
              <li key={p.id} className="promo">
                <strong>{tr(p.title, lang)}</strong>
                {tr(p.conditions, lang) && <p>{tr(p.conditions, lang)}</p>}
                <small>{fill(t.store.until, { date: dateFormat.format(new Date(p.ends_at)) })}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
