"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";

import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { SelectField } from "../../../../components/ui/Field";
import FilterBar from "../../../../components/ui/FilterBar";
import Pagination from "../../../../components/ui/Pagination";
import { api, apiAll, query, type Page } from "../../../../lib/api";
import { formatDateTime } from "../../../../lib/format";
import { fill } from "../../../../lib/i18n";
import { NOTIFY_EVENT, OPEN_EVENT } from "../../../../lib/notifications";
import { toneOf } from "../../../../lib/status";
import type { Store, Submission, SubmissionKind, SubmissionStatus } from "../../../../lib/types";
import { useUrlFilters } from "../../../../lib/useUrlFilters";

const KEYS = ["status", "kind", "store", "page"] as const;
const STATUSES: SubmissionStatus[] = ["pending", "approved", "rejected", "applied"];
const KINDS: SubmissionKind[] = ["product_new", "product_price", "product_stock", "promo_new", "promo_edit", "store_info"];

function ModerationList() {
  const { lang, t, handleError } = useSession();
  const m = t.moderation;
  usePageTitle(m.title);
  const { values, set } = useUrlFilters(KEYS);
  // No status in the address = the waiting ones (the moderator's work list); "all" shows every status.
  const status = values.status === "all" ? "" : values.status || "pending";
  const page = Number(values.page) || 1;
  const [data, setData] = useState<Page<Submission> | null>(null);
  const [loading, setLoading] = useState(true);
  const [upto, setUpto] = useState(0);
  const [reload, setReload] = useState(0);
  const [stores, setStores] = useState<Store[]>([]);

  useEffect(() => {
    apiAll<Store>("stores").then(setStores).catch(handleError);
  }, [handleError]);

  useEffect(() => {
    let alive = true; // an older answer must not replace the list of a newer filter
    setLoading(true);
    api<Page<Submission>>(`submissions${query({ status, kind: values.kind, store: values.store, page })}`)
      .then((next) => {
        if (!alive) return;
        setData(next);
        // The whole newest page of "took effect without approval" is on screen: the news up to here is seen.
        if (status === "applied" && !values.kind && !values.store && page === 1) setUpto(next.results[0]?.id ?? 0);
      })
      .catch((err) => alive && handleError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [status, values.kind, values.store, page, reload, handleError]);
  useEffect(() => {
    const again = () => setReload((n) => n + 1);
    window.addEventListener(OPEN_EVENT, again);
    return () => window.removeEventListener(OPEN_EVENT, again);
  }, []);

  // Opening "took effect without approval" is looking at the news: the notice in the top bar goes away for this user.
  useEffect(() => {
    if (!upto) return;
    api("notifications/seen", { method: "POST", body: { upto } })
      .then(() => window.dispatchEvent(new Event(NOTIFY_EVENT)))
      .catch(handleError);
  }, [upto, handleError]);

  const filtered = Boolean(values.status || values.kind || values.store);
  return (
    <>
      <div className="page-head">
        <h1>{m.title}</h1>
      </div>
      <FilterBar label={m.title} active={filtered} resetLabel={t.actions.reset} onReset={() => set({ status: "", kind: "", store: "" })}>
        <SelectField label={m.status} value={values.status === "all" ? "all" : status} onChange={(e) => set({ status: e.target.value === "pending" ? "" : e.target.value })}>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {t.status[st]}
            </option>
          ))}
          <option value="all">{m.all}</option>
        </SelectField>
        <SelectField label={m.kind} value={values.kind} onChange={(e) => set({ kind: e.target.value })}>
          <option value="">{m.all}</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t.kinds[k]}
            </option>
          ))}
        </SelectField>
        <SelectField label={m.store} value={values.store} onChange={(e) => set({ store: e.target.value })}>
          <option value="">{m.all}</option>
          {stores.map((st) => (
            <option key={st.id} value={st.id}>
              {st.name}
            </option>
          ))}
        </SelectField>
      </FilterBar>
      <DataTable
        caption={m.caption}
        t={t.table}
        loading={loading && !data}
        rows={data?.results ?? []}
        rowKey={(sub) => sub.id}
        columns={[
          { key: "date", header: m.colDate, cell: (sub) => <span className="num">{formatDateTime(sub.created_at, lang)}</span> },
          { key: "store", header: m.colStore, cell: (sub) => sub.store_name },
          {
            key: "kind",
            header: m.colKind,
            cell: (sub) => (
              <Link href={`/${lang}/moderation/${sub.id}`}>
                <strong>{t.kinds[sub.kind] ?? sub.kind}</strong>
              </Link>
            ),
          },
          { key: "summary", header: m.colSummary, cell: (sub) => sub.summary || "—" },
          { key: "source", header: m.colSource, cell: (sub) => m.source[sub.source] },
          { key: "status", header: m.colStatus, cell: (sub) => <Badge tone={toneOf(sub.status)}>{t.status[sub.status]}</Badge> },
        ]}
        actions={(sub) => (
          <Link className="btn btn--ghost btn--sm" href={`/${lang}/moderation/${sub.id}`} aria-label={`${m.open}: ${fill(m.detailTitle, { id: sub.id })}`}>
            {m.open}
          </Link>
        )}
        empty={
          status === "pending" && !filtered ? (
            <EmptyState icon="✓" title={m.emptyPendingTitle} text={m.emptyPendingText} />
          ) : (
            <EmptyState title={m.emptyTitle} text={m.emptyText} />
          )
        }
      />
      {data && <Pagination page={page} pageSize={20} total={data.count} onChange={(p) => set({ page: String(p) })} t={t.pagination} />}
    </>
  );
}

export default function ModerationPage() {
  return (
    <Suspense>
      <ModerationList />
    </Suspense>
  );
}
