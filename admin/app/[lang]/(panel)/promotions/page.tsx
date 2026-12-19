"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";

import DemoBadge from "../../../../components/DemoBadge";
import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import Button from "../../../../components/ui/Button";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { SelectField, TextField } from "../../../../components/ui/Field";
import FilterBar from "../../../../components/ui/FilterBar";
import Modal from "../../../../components/ui/Modal";
import Pagination from "../../../../components/ui/Pagination";
import { useToast } from "../../../../components/ui/Toast";
import { api, apiAll, query, type Page } from "../../../../lib/api";
import { formatDate } from "../../../../lib/format";
import { fill } from "../../../../lib/i18n";
import { toneOf } from "../../../../lib/status";
import { tr, type Promotion, type PromotionStatus, type Store } from "../../../../lib/types";
import { useUrlFilters } from "../../../../lib/useUrlFilters";

const KEYS = ["q", "status", "store", "page"] as const;
const STATUSES: PromotionStatus[] = ["active", "upcoming", "ended", "hidden"];

function PromotionList() {
  const { lang, t, can, handleError } = useSession();
  const p = t.promotions;
  const toast = useToast();
  usePageTitle(p.title);
  const { values, set } = useUrlFilters(KEYS);
  const page = Number(values.page) || 1;
  const [data, setData] = useState<Page<Promotion> | null>(null);
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [search, setSearch] = useState(values.q);
  const [toDelete, setToDelete] = useState<Promotion | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    apiAll<Store>("stores").then(setStores).catch(handleError);
  }, [handleError]);

  const load = useCallback(() => {
    setLoading(true);
    api<Page<Promotion>>(`promotions${query({ q: values.q, status: values.status, store: values.store, page })}`)
      .then(setData)
      .catch(handleError)
      .finally(() => setLoading(false));
  }, [values.q, values.status, values.store, page, handleError]);
  useEffect(load, [load]);
  useEffect(() => setSearch(values.q), [values.q]);

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`promotions/${toDelete.id}`, { method: "DELETE" });
      toast("success", p.deleted);
      setToDelete(null);
      load();
    } catch (err) {
      handleError(err);
    }
    setDeleting(false);
  }

  const filtered = Boolean(values.q || values.status || values.store);
  return (
    <>
      <div className="page-head">
        <h1>{p.title}</h1>
        {can("promotions.add_promotion") && (
          <Link className="btn btn--primary" href={`/${lang}/promotions/new`}>
            {p.add}
          </Link>
        )}
      </div>
      <FilterBar
        label={p.search}
        active={filtered}
        resetLabel={t.actions.reset}
        onSubmit={() => set({ q: search.trim() })}
        onReset={() => set({ q: "", status: "", store: "" })}
      >
        <TextField
          className="field--search"
          label={p.search}
          type="search"
          placeholder={p.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onBlur={() => search.trim() !== values.q && set({ q: search.trim() })}
        />
        <SelectField label={p.status} hint={p.statusHint} value={values.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">{p.all}</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {t.status[st]}
            </option>
          ))}
        </SelectField>
        <SelectField label={p.store} value={values.store} onChange={(e) => set({ store: e.target.value })}>
          <option value="">{p.all}</option>
          {stores.map((st) => (
            <option key={st.id} value={st.id}>
              {st.name}
            </option>
          ))}
        </SelectField>
      </FilterBar>
      <DataTable
        caption={p.caption}
        t={t.table}
        loading={loading && !data}
        rows={data?.results ?? []}
        rowKey={(promo) => promo.id}
        columns={[
          {
            key: "title",
            header: p.colTitle,
            cell: (promo) => (
              <>
                <Link href={`/${lang}/promotions/${promo.id}`}>
                  <strong>{tr(promo, "title", lang)}</strong>
                </Link>
                {promo.is_demo && <DemoBadge />}
              </>
            ),
          },
          { key: "store", header: p.colStore, cell: (promo) => promo.store_name ?? p.wholeMall },
          {
            key: "dates",
            header: p.colDates,
            cell: (promo) => (
              <span className="num">
                {formatDate(promo.starts_at, lang)} – {formatDate(promo.ends_at, lang)}
              </span>
            ),
          },
          { key: "status", header: p.colStatus, cell: (promo) => <Badge tone={toneOf(promo.status)}>{t.status[promo.status]}</Badge> },
        ]}
        actions={(promo) => (
          <>
            <Link className="btn btn--ghost btn--sm" href={`/${lang}/promotions/${promo.id}`}>
              {t.actions.edit}
            </Link>
            {can("promotions.delete_promotion") && (
              <Button size="sm" variant="ghost" onClick={() => setToDelete(promo)} aria-label={`${t.actions.delete}: ${tr(promo, "title", lang)}`}>
                {t.actions.delete}
              </Button>
            )}
          </>
        )}
        empty={filtered ? <EmptyState title={t.empty.noResults} text={t.empty.noResultsText} /> : <EmptyState title={p.emptyTitle} text={p.emptyText} />}
      />
      {data && <Pagination page={page} pageSize={20} total={data.count} onChange={(n) => set({ page: String(n) })} t={t.pagination} />}
      <Modal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={fill(p.deleteTitle, { name: toDelete ? tr(toDelete, "title", lang) : "" })}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)} autoFocus>
              {t.stores.keep}
            </Button>
            <Button variant="danger" loading={deleting} onClick={remove}>
              {p.deleteConfirm}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{p.deleteText}</p>
      </Modal>
    </>
  );
}

export default function PromotionsPage() {
  return (
    <Suspense>
      <PromotionList />
    </Suspense>
  );
}
