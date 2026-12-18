import ErrorNotice from "../../../components/ErrorNotice";
import PromotionCard from "../../../components/PromotionCard";
import { TrackView } from "../../../components/Track";
import { ApiError, getPromotions } from "../../../lib/api";
import { getDictionary } from "../../../lib/i18n";
import { isLocale } from "../../../lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).promotions.title } : {};
}

// The API returns only active promotions (published, started, not ended), so nothing is filtered here.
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
      {promotions.length === 0 ? (
        <p className="notice">{t.promotions.empty}</p>
      ) : (
        <div className="promo-grid">
          {promotions.map((p) => (
            <PromotionCard key={p.id} p={p} lang={lang} t={t.promotions} heading="h2" />
          ))}
        </div>
      )}
    </>
  );
}
