import { Suspense } from "react";

import ErrorNotice from "../../../components/ErrorNotice";
import FloorMap, { type MapFloor } from "../../../components/FloorMap";
import { ApiError, getCatalog } from "../../../lib/api";
import { readFloorPlan, readUploadedPlan } from "../../../lib/floorPlans";
import { getDictionary } from "../../../lib/i18n";
import { isLocale } from "../../../lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return isLocale(lang) ? { title: getDictionary(lang).map.title } : {};
}

export default async function MapPage({ params }: { params: Promise<{ lang: string }> }) {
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

  const floors: MapFloor[] = [];
  for (const floor of catalog.floors) {
    // The plan uploaded in the staff panel wins; the file in public/maps stays as the fallback.
    const svg = (floor.plan_url && (await readUploadedPlan(floor.plan_url))) || (await readFloorPlan(floor.svg_file));
    if (svg && floor.building) floors.push({ building: floor.building, number: floor.number, name: floor.name, svg, zones: floor.zones });
  }

  return (
    <>
      <h1 className="page-title">{t.map.title}</h1>
      <p className="lead">{t.map.intro}</p>
      <Suspense
        fallback={
          <div className="screen-tall">
            <p className="notice">{t.map.loading}</p>
          </div>
        }
      >
        <FloorMap
          lang={lang}
          t={t.map}
          floors={floors}
          stores={catalog.stores.map((s) => ({ slug: s.slug, name: s.name, building: s.building, floor: s.floor, zone: s.zone }))}
        />
      </Suspense>
    </>
  );
}
