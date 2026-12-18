import { notFound } from "next/navigation";

import ErrorNotice from "../../../components/ErrorNotice";
import { ApiError, getMallInfo } from "../../../lib/api";
import { getDictionary } from "../../../lib/i18n";
import { isLocale, tr } from "../../../lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).privacy.title } : {};
}

/**
 * Privacy policy: shows only the text the mall entered in the staff panel (Kontent). Nobody writes legal text for
 * the mall here (gap review #8, OPEN_QUESTIONS #51), so while it is empty this page does not exist (404).
 */
export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  let mall;
  try {
    mall = await getMallInfo();
  } catch (err) {
    if (err instanceof ApiError) return <ErrorNotice t={t} />;
    throw err;
  }
  const text = mall ? tr(mall.privacy, lang) : "";
  if (!text) notFound();

  return (
    <article className="privacy-page">
      <h1 className="page-title">{t.privacy.title}</h1>
      {text.split(/\n{2,}/).map((part, i) => (
        <p key={i}>{part}</p>
      ))}
    </article>
  );
}
