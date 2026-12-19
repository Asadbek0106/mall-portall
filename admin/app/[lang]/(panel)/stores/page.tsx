"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";

import DemoBadge from "../../../../components/DemoBadge";
import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import Button from "../../../../components/ui/Button";
import DataTable, { type Sort } from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { SelectField, TextField } from "../../../../components/ui/Field";
import FilterBar from "../../../../components/ui/FilterBar";
import Modal from "../../../../components/ui/Modal";
import Pagination from "../../../../components/ui/Pagination";
import { useToast } from "../../../../components/ui/Toast";
import { api, query, type Page } from "../../../../lib/api";
import { fill } from "../../../../lib/i18n";
import { tr, type Category, type Floor, type Store } from "../../../../lib/types";
import { useUrlFilters } from "../../../../lib/useUrlFilters";

const KEYS = ["q", "floor", "category", "status", "ordering", "page"] as const;
const PAGE_SIZE = 20;

function StoreList() {
  const { lang, t, can, handleError } = useSession();
  const s = t.stores;
  const toast = useToast();
  usePageTitle(s.title);
  const { values, set } = useUrlFilters(KEYS);
  const [data, setData] = useState<Page<Store> | null>(null);
  const [loading, setLoading] = useState(true);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState(values.q);
  const [toDelete, setToDelete] = useState<Store | null>(null);
  const [deleting, setDeleting] = useState(false);
  const page = Number(values.page) || 1;

  useEffect(() => {
    Promise.all([api<Floor[]>("floors"), api<Category[]>("categories")])
      .then(([f, c]) => {
        setFloors(f);
        setCategories(c);
      })
      .catch(handleError);
  }, [handleError]);

  const load = useCallback(() => {
    setLoading(true);
    api<Page<Store>>(`stores${query({ ...values, page })}`)
      .then(setData)
      .catch(handleError)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.q, values.floor, values.category, values.status, values.ordering, page, handleError]);

  useEffect(load, [load]);
  useEffect(() => setSearch(values.q), [values.q]);

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`stores/${toDelete.id}`, { method: "DELETE" });
      toast("success", s.deleted);
      setToDelete(null);
      load();
    } catch (err) {
      handleError(err);
    }
    setDeleting(false);
  }

  const floorName = (store: Store) =>
    store.floor ? `${fill(s.floorLabel, { building: store.floor.building ?? "—", number: store.floor.number })} · ${store.zone_code}` : s.noPlace;
  const categoryNames = (ids: number[]) => categories.filter((c) => ids.includes(c.id)).map((c) => tr(c, "name", lang)).join(", ");
  const sort: Sort = values.ordering ? { key: values.ordering.replace("-", ""), dir: values.ordering.startsWith("-") ? "desc" : "asc" } : { key: "name", dir: "asc" };
  const filtered = Boolean(values.q || values.floor || values.category || values.status);

  return (
    <>
      <div className="page-head">
        <h1>{s.title}</h1>
        <div className="page-head__actions">
          {can("catalog.add_store") && can("catalog.change_store") && (
            <Link className="btn btn--ghost" href={`/${lang}/stores/import`}>
              {s.import}
            </Link>
          )}
          {can("catalog.add_store") && (
            <Link className="btn btn--primary" href={`/${lang}/stores/new`}>
              {s.add}
            </Link>
          )}
        </div>
      </div>
      <FilterBar
        label={s.search}
        active={filtered}
        resetLabel={t.actions.reset}
        onSubmit={() => set({ q: search.trim() })}
        onReset={() => set({ q: "", floor: "", category: "", status: "" })}
      >
        <TextField
          className="field--search"
          label={s.search}
          type="search"
          placeholder={s.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onBlur={() => search.trim() !== values.q && set({ q: search.trim() })}
        />
        <SelectField label={s.floor} value={values.floor} onChange={(e) => set({ floor: e.target.value })}>
          <option value="">{s.all}</option>
          {floors.map((f) => (
            <option key={f.id} value={f.id}>
              {fill(s.floorLabel, { building: f.building_code ?? "—", number: f.number })}
            </option>
          ))}
        </SelectField>
        <SelectField label={s.category} value={values.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="">{s.all}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {tr(c, "name", lang)}
            </option>
          ))}
        </SelectField>
        <SelectField label={s.status} value={values.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">{s.all}</option>
          <option value="published">{s.published}</option>
          <option value="hidden">{s.hidden}</option>
        </SelectField>
      </FilterBar>
      <DataTable
        caption={s.caption}
        t={t.table}
        loading={loading && !data}
        rows={data?.results ?? []}
        rowKey={(store) => store.id}
        sort={sort}
        onSort={(next) => set({ ordering: next ? `${next.dir === "desc" ? "-" : ""}${next.key}` : "" })}
        columns={[
          {
            key: "name",
            header: s.colName,
            sortable: true,
            cell: (store) => (
              <>
                <Link href={`/${lang}/stores/${store.id}`}>
                  <strong>{store.name}</strong>
                </Link>
                {store.is_demo && <DemoBadge />}
              </>
            ),
          },
          { key: "place", header: s.colPlace, cell: floorName },
          { key: "categories", header: s.colCategories, cell: (store) => categoryNames(store.categories) || "—" },
          { key: "phone", header: s.colPhone, cell: (store) => <span className="num">{store.phone || "—"}</span> },
          {
            key: "status",
            header: s.colStatus,
            cell: (store) => <Badge tone={store.is_published ? "success" : "neutral"}>{store.is_published ? s.published : s.hidden}</Badge>,
          },
        ]}
        actions={(store) => (
          <>
            <Link className="btn btn--ghost btn--sm" href={`/${lang}/stores/${store.id}`}>
              {t.actions.edit}
            </Link>
            {can("catalog.delete_store") && (
              <Button size="sm" variant="ghost" onClick={() => setToDelete(store)} aria-label={`${t.actions.delete}: ${store.name}`}>
                {t.actions.delete}
              </Button>
            )}
          </>
        )}
        empty={
          filtered ? (
            <EmptyState title={t.empty.noResults} text={t.empty.noResultsText} />
          ) : (
            <EmptyState title={s.emptyTitle} text={s.emptyText} />
          )
        }
      />
      {data && <Pagination page={page} pageSize={PAGE_SIZE} total={data.count} onChange={(p) => set({ page: String(p) })} t={t.pagination} />}
      <Modal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={fill(s.deleteTitle, { name: toDelete?.name ?? "" })}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)} autoFocus>
              {s.keep}
            </Button>
            <Button variant="danger" loading={deleting} onClick={remove}>
              {s.deleteConfirm}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{s.deleteText}</p>
      </Modal>
    </>
  );
}

export default function StoresPage() {
  return (
    <Suspense>
      <StoreList />
    </Suspense>
  );
}
