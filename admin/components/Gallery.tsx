"use client";

import { useMemo, useState } from "react";

import { DEMO_CATEGORIES, DEMO_STORES, type DemoStore } from "../lib/demo";
import { fill, type Dictionary } from "../lib/i18n";
import type { Locale } from "../lib/locale";
import { toneOf, type ModerationStatus, type PromotionStatus, type StoreStatus } from "../lib/status";
import LangSwitch from "./LangSwitch";
import ThemeSwitch from "./ThemeSwitch";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import DataTable, { type Sort } from "./ui/DataTable";
import EmptyState from "./ui/EmptyState";
import { Checkbox, SelectField, TextArea, TextField } from "./ui/Field";
import FilterBar from "./ui/FilterBar";
import { Loading } from "./ui/Loading";
import Modal from "./ui/Modal";
import Pagination from "./ui/Pagination";
import { useToast } from "./ui/Toast";

const SWATCHES = [
  "--color-bg", "--color-surface", "--color-surface-raised", "--color-surface-sunken", "--color-border-strong",
  "--color-text", "--color-text-muted", "--color-accent", "--color-secondary",
  "--color-success", "--color-warning", "--color-danger", "--color-info",
];
const STATUSES: (ModerationStatus | PromotionStatus | StoreStatus)[] = [
  "pending", "approved", "rejected", "applied", "active", "upcoming", "ended", "hidden", "published",
];
const PAGE_SIZE = 5;

/** Every admin component on one page, with DEMO data, so the design can be checked before the real pages. */
export default function Gallery({ lang, t }: { lang: Locale; t: Dictionary }) {
  const toast = useToast();
  const ds = t.ds;
  const [q, setQ] = useState("");
  const [floor, setFloor] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "name", dir: "asc" });
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<DemoStore | null>(null);
  const [phone, setPhone] = useState("+998 71 000-31-04");
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const found = DEMO_STORES.filter(
      (s) => (!needle || s.name.toLowerCase().includes(needle) || s.phone.includes(needle)) && (!floor || String(s.floor) === floor),
    );
    if (sort) {
      found.sort((a, b) => {
        const x = sort.key === "floor" ? a.floor - b.floor : a.name.localeCompare(b.name);
        return sort.dir === "asc" ? x : -x;
      });
    }
    return found;
  }, [q, floor, sort]);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filtered = Boolean(q || floor);

  function save() {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      toast("success", t.toast.saved);
    }, 900);
  }

  return (
    <>
      <p className="demo-banner" role="note">
        <span aria-hidden="true">ⓘ</span>
        {t.demo.gallery}
      </p>
      <main id="main" style={{ maxWidth: "var(--admin-content)", margin: "0 auto", padding: "var(--space-6) var(--space-4)", display: "grid", gap: "var(--space-6)" }}>
        <header className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h1>{ds.title}</h1>
            <p className="muted" style={{ margin: "var(--space-1) 0 0" }}>{ds.intro}</p>
          </div>
          <div className="row">
            <ThemeSwitch t={t.theme} />
            <LangSwitch lang={lang} t={t.lang} />
          </div>
        </header>

        <section className="panel" aria-labelledby="ds-colors">
          <h2 id="ds-colors">{ds.colors}</h2>
          <div className="swatches">
            {SWATCHES.map((name) => (
              <div key={name} className="swatch">
                <span className="swatch__chip" style={{ background: `var(${name})` }} />
                <code>{name}</code>
              </div>
            ))}
          </div>
        </section>

        <section className="panel" aria-labelledby="ds-buttons">
          <h2 id="ds-buttons">{ds.buttons}</h2>
          <div className="row">
            <Button variant="primary">{t.actions.save}</Button>
            <Button>{t.actions.edit}</Button>
            <Button variant="ghost">{t.actions.cancel}</Button>
            <Button variant="danger">{t.actions.delete}</Button>
            <Button variant="primary" loading loadingLabel={t.actions.saving}>{t.actions.save}</Button>
            <Button disabled>{t.actions.add}</Button>
            <Button size="sm">{t.actions.approve}</Button>
          </div>
        </section>

        <section className="panel" aria-labelledby="ds-badges">
          <h2 id="ds-badges">{ds.badges}</h2>
          <div className="row">
            {STATUSES.map((s) => (
              <Badge key={s} tone={toneOf(s)}>{t.status[s]}</Badge>
            ))}
            <Badge tone="accent">DEMO</Badge>
          </div>
        </section>

        <section className="panel" aria-labelledby="ds-form">
          <h2 id="ds-form">{ds.form}</h2>
          <form className="form" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <div className="form-row">
              <TextField label={ds.storeName} hint={ds.storeNameHint} required requiredLabel={t.form.required} defaultValue="Bahor Beauty" />
              <TextField
                label={ds.phone}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={phone.startsWith("+998") ? undefined : ds.phoneError}
              />
              <SelectField label={ds.category} defaultValue={DEMO_CATEGORIES[0]?.slug}>
                {DEMO_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name[lang]}</option>
                ))}
              </SelectField>
            </div>
            <TextArea label={ds.description} rows={3} />
            <Checkbox label={ds.published} defaultChecked />
            <div className="row">
              <Button type="submit" variant="primary" loading={busy} loadingLabel={t.actions.saving}>{t.actions.save}</Button>
              <Button variant="ghost">{t.actions.cancel}</Button>
            </div>
          </form>
        </section>

        <section className="panel" aria-labelledby="ds-table">
          <h2 id="ds-table">{ds.filters} · {ds.table}</h2>
          <FilterBar label={ds.filters} active={filtered} resetLabel={t.actions.reset} onReset={() => { setQ(""); setFloor(""); setPage(1); }}>
            <TextField className="field--search" label={t.actions.search} type="search" placeholder={ds.searchStores} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <SelectField label={ds.floor} value={floor} onChange={(e) => { setFloor(e.target.value); setPage(1); }}>
              <option value="">{ds.all}</option>
              {[1, 2, 3].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </SelectField>
          </FilterBar>
          <DataTable
            caption={ds.storesCaption}
            t={t.table}
            rows={pageRows}
            rowKey={(s) => s.slug}
            sort={sort}
            onSort={(s) => setSort(s)}
            columns={[
              { key: "name", header: ds.colStore, sortable: true, cell: (s) => <strong>{s.name}</strong> },
              { key: "floor", header: ds.colPlace, sortable: true, cell: (s) => `${s.building} · ${s.floor} · ${s.zone}` },
              { key: "phone", header: ds.colPhone, cell: (s) => <span className="num">{s.phone}</span> },
              { key: "status", header: ds.colStatus, cell: (s) => <Badge tone={toneOf(s.status)}>{t.status[s.status]}</Badge> },
            ]}
            actions={(s) => (
              <>
                <Button size="sm" variant="ghost">{t.actions.edit}</Button>
                <Button size="sm" variant="ghost" onClick={() => setToDelete(s)} aria-label={`${t.actions.delete}: ${s.name}`}>
                  {t.actions.delete}
                </Button>
              </>
            )}
            empty={<EmptyState title={t.empty.noResults} text={t.empty.noResultsText} />}
          />
          <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onChange={setPage} t={t.pagination} />
        </section>

        <section className="panel" aria-labelledby="ds-states">
          <h2 id="ds-states">{ds.states}</h2>
          <h3>{ds.loadingTitle}</h3>
          <Loading label={t.table.loading} />
          <DataTable caption={ds.storesCaption} t={t.table} loading rows={[]} rowKey={() => 0}
            columns={[{ key: "a", header: ds.colStore, cell: () => null }, { key: "b", header: ds.colPlace, cell: () => null }, { key: "c", header: ds.colStatus, cell: () => null }]} />
          <h3>{ds.emptyTitle}</h3>
          <EmptyState title={t.empty.noData} text={t.empty.noDataText} action={<Button variant="primary">{t.actions.add}</Button>} />
        </section>

        <section className="panel" aria-labelledby="ds-feedback">
          <h2 id="ds-feedback">{ds.feedback}</h2>
          <div className="row">
            <Button variant="danger" onClick={() => setToDelete(DEMO_STORES[0])}>{ds.openModal}</Button>
            <Button onClick={() => toast("success", t.toast.saved)}>{ds.showToast}</Button>
            <Button onClick={() => toast("danger", t.toast.error)}>{ds.showError}</Button>
          </div>
        </section>
      </main>

      <Modal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={t.confirm.deleteTitle}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)} autoFocus>{t.actions.cancel}</Button>
            <Button variant="danger" onClick={() => { setToDelete(null); toast("success", t.toast.deleted); }}>{t.actions.delete}</Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{fill(t.confirm.deleteText, { name: toDelete?.name ?? "" })}</p>
      </Modal>
    </>
  );
}
