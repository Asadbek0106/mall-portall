import Link from "next/link";

import ErrorNotice from "../../../components/ErrorNotice";
import Icon from "../../../components/Icon";
import { ApiError, getCatalog, getMallInfo, telegramHref, telHref } from "../../../lib/api";
import { fill, getDictionary } from "../../../lib/i18n";
import { isLocale, tr } from "../../../lib/locale";
import { mallStats } from "../../../lib/place";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).about.title } : {};
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return null;
  const t = getDictionary(lang);

  let data;
  try {
    data = await Promise.all([getMallInfo(), getCatalog()]);
  } catch (err) {
    if (err instanceof ApiError) return <ErrorNotice t={t} />;
    throw err;
  }
  const [mall, catalog] = data;
  // The text from the staff panel (Kontent → "Biz haqimizda"); the built-in demo intro until it is filled in.
  const about = mall ? tr(mall.about, lang) : "";
  const stats = mallStats(catalog.floors, catalog.stores.length);

  return (
    <>
      <h1 className="page-title">{t.about.title}</h1>
      {about ? (
        about.split(/\n{2,}/).map((part, i) => (
          <p key={i} className={i === 0 ? "lead" : undefined}>
            {part}
          </p>
        ))
      ) : (
        <p className="lead">{t.about.intro}</p>
      )}
      {mall?.video_url && (
        <p>
          <a href={mall.video_url} target="_blank" rel="noopener noreferrer" className="button">
            <Icon name="play" size={20} /> {t.about.video}
          </a>
        </p>
      )}
      <ul className="chips about-stats">
        {stats.blocks && <li className="chip">{fill(t.about.blocksCount, { count: stats.blocks })}</li>}
        <li className="chip">{fill(t.about.floorsCount, { count: stats.floors })}</li>
        <li className="chip">{fill(t.about.storesCount, { count: stats.stores })}</li>
      </ul>
      {mall ? (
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
      ) : (
        <p className="notice">{t.about.notFilled}</p>
      )}
      <p className="section">
        <Link href={`/${lang}/map`} className="button">
          <Icon name="pin" size={20} /> {t.home.openMap}
        </Link>
      </p>
    </>
  );
}
