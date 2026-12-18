"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { api } from "../../../../lib/api";
import { floorName } from "../../../../lib/format";
import { fill } from "../../../../lib/i18n";
import type { Floor } from "../../../../lib/types";

export default function FloorsPage() {
  const { lang, t, handleError } = useSession();
  const f = t.floors;
  usePageTitle(f.title);
  const [floors, setFloors] = useState<Floor[] | null>(null);

  useEffect(() => {
    api<Floor[]>("floors").then(setFloors).catch(handleError);
  }, [handleError]);

  return (
    <>
      <div className="page-head">
        <h1>{f.title}</h1>
      </div>
      <DataTable
        caption={f.caption}
        t={t.table}
        loading={floors === null}
        rows={floors ?? []}
        rowKey={(floor) => floor.id}
        columns={[
          {
            key: "floor",
            header: f.colFloor,
            cell: (floor) => (
              <Link href={`/${lang}/floors/${floor.id}`}>
                <strong>{floorName(floor, t.stores.floorLabel)}</strong>
              </Link>
            ),
          },
          { key: "zones", header: f.colZones, cell: (floor) => <span className="num">{floor.zones_count}</span> },
          {
            key: "plan",
            header: f.colPlan,
            cell: (floor) =>
              floor.plan_url ? <Badge tone="success">{f.planUploaded}</Badge> : <span className="muted">{fill(f.planDefault, { file: floor.svg_file || "—" })}</span>,
          },
        ]}
        actions={(floor) => (
          <Link className="btn btn--ghost btn--sm" href={`/${lang}/floors/${floor.id}`} aria-label={`${f.open}: ${floorName(floor, t.stores.floorLabel)}`}>
            {f.open}
          </Link>
        )}
        empty={<EmptyState title={f.emptyTitle} text={f.emptyText} />}
      />
    </>
  );
}
