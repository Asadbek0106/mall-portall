import ErrorNotice from "../../../components/ErrorNotice";
import ActivePromotions from "../../../components/ActivePromotions";
import { TrackView } from "../../../components/Track";
import { ApiError, getPromotions } from "../../../lib/api";
import { promoPeriods } from "../../../lib/dates";
import { getDictionary } from "../../../lib/i18n";
import { isLocale } from "../../../lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).promotions.title } : {};
}

// The API returns only active promotions (published, started, not ended). The page is cached, so the browser also
// hides a promotion that ends while the page waits in the cache (ActivePromotions).
export default async function PromotionsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return null;
  const t = getDictionary(lang);

  let promotions;
  try {
    promotions = await getPromotions();
  } catch (err) {
    if (err instanceof ApiError) return <ErrorNotice t={t} />;
    throw err;
  }

  return (
    <>
      <TrackView event={{ kind: "promo_view" }} lang={lang} />
      <h1 className="page-title">{t.promotions.title}</h1>
      <p className="lead">{t.promotions.intro}</p>
      <ActivePromotions
        promotions={promotions}
        periods={promoPeriods(promotions, lang, t.promotions.period)}
        lang={lang}
        t={t.promotions}
        heading="h2"
        empty={<p className="notice">{t.promotions.empty}</p>}
      />
    </>
  );
}
