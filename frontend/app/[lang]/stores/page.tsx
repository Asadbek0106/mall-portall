import { Suspense } from "react";

import ErrorNotice from "../../../components/ErrorNotice";
import StoreBrowser from "../../../components/StoreBrowser";
import { ApiError, getCatalog } from "../../../lib/api";
import { getDictionary } from "../../../lib/i18n";
import { isLocale } from "../../../lib/locale";
import { buildingsOf } from "../../../lib/place";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).stores.title } : {};
}

export default async function StoresPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return null;
  const t = getDictionary(lang);

  let catalog;
  try {
    catalog = await getCatalog();
  } catch (err) {
    if (err instanceof ApiError) return <ErrorNotice t={t} />;
    throw err;
  }

  return (
    <>
      <div className="stores-head">
        <h1 className="page-title">{t.stores.title}</h1>
        <p className="lead">{t.stores.intro}</p>
      </div>
      {/* Filtering runs in the browser over all stores, so results update while typing. */}
      <Suspense fallback={<div className="screen-tall" />}>
        <StoreBrowser
          lang={lang}
          t={t.stores}
          stores={catalog.stores}
          categories={catalog.categories}
          // One option per floor number: "2-qavat" means the 2nd floor of any block (the block has its own filter).
          floors={[...new Map(catalog.floors.map((f) => [f.number, { number: f.number, name: f.name }])).values()].sort(
            (a, b) => a.number - b.number,
          )}
          buildings={buildingsOf(catalog.floors)}
        />
      </Suspense>
    </>
  );
}
