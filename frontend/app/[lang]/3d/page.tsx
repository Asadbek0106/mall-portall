import { Suspense } from "react";

import Explorer from "../../../components/demo3d/Explorer";
import { getDictionary } from "../../../lib/i18n";
import { isLocale } from "../../../lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).demo3d.title } : {};
}

// Synthetic demo: no backend call. The page HTML is static; the 3D scene loads only in the browser.
export default async function Demo3DPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return null;
  const dict = getDictionary(lang);
  const t = dict.demo3d;
  return (
    <Suspense fallback={<p className="notice">{t.loading3d}</p>}>
      <Explorer lang={lang} t={t} siteName={dict.siteName} />
    </Suspense>
  );
}
