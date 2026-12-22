import { notFound } from "next/navigation";

import Cabinet from "../../../components/Cabinet";
import { getDictionary } from "../../../lib/i18n";
import { isLocale } from "../../../lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return { title: isLocale(lang) ? getDictionary(lang).cabinet.title : undefined, robots: { index: false } };
}

/** The tenant's own store. The page itself is an empty shell: the data comes only to a verified tenant. */
export default async function CabinetPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Cabinet t={getDictionary(lang).cabinet} />;
}
