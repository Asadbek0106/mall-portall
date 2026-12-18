import { notFound } from "next/navigation";

import Gallery from "../../../components/Gallery";
import { getDictionary } from "../../../lib/i18n";
import { isLocale } from "../../../lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).ds.title } : {};
}

export default async function DesignSystemPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Gallery lang={lang} t={getDictionary(lang)} />;
}
