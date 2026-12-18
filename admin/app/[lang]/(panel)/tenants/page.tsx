"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";

import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import Button from "../../../../components/ui/Button";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { SelectField } from "../../../../components/ui/Field";
import Modal from "../../../../components/ui/Modal";
import Pagination from "../../../../components/ui/Pagination";
import { useToast } from "../../../../components/ui/Toast";
import { api, apiAll, query, type Page } from "../../../../lib/api";
import { formatDateTime } from "../../../../lib/format";
import { fill } from "../../../../lib/i18n";
import type { Store } from "../../../../lib/types";
import { useUrlFilters } from "../../../../lib/useUrlFilters";

type Invite = {
  id: number;
  store: number;
  store_name: string;
  code: string;
  command: string;
  created_at: string;
  expires_at: string;
  used_by: number | null;
  used_at: string | null;
  usable: boolean;
};
type Tenant = { id: number; telegram_id: number; store: number; store_name: string; language: string; created_at: string; last_seen: string | null };

function TenantsView() {
  const { t } = useSession();
  usePageTitle(t.tenants.title);
  return (
    <>
      <div className="page-head">
        <h1>{t.tenants.title}</h1>
      </div>
      <p className="muted">{t.tenants.intro}</p>
      <Invites />
      <Linked />
    </>
  );
}

function Invites() {
  const { lang, t, can, handleError } = useSession();
  const n = t.tenants;
  const toast = useToast();
  const { values, set } = useUrlFilters(["ipage"] as const);
  const page = Number(values.ipage) || 1;
  const [data, setData] = useState<Page<Invite> | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [store, setStore] = useState("");
  const [storeError, setStoreError] = useState("");
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Invite | null>(null);

  const load = useCallback(() => {
    api<Page<Invite>>(`invites${query({ page })}`).then(setData).catch(handleError);
  }, [page, handleError]);
  useEffect(load, [load]);
  useEffect(() => {
    if (can("bot.add_tenantinvite")) apiAll<Store>("stores").then(setStores).catch(handleError);
  }, [can, handleError]);

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!store) {
      setStoreError(n.storeRequired);
      return;
    }
    setCreating(true);
    try {
      const invite = await api<Invite>("invites", { method: "POST", body: { store: Number(store) } });
      toast("success", fill(n.created, { code: invite.code }));
      setStore("");
      if (page === 1) load();
      else set({ ipage: "" });
    } catch (err) {
      handleError(err);
    }
    setCreating(false);
  }

  async function remove() {
    if (!toDelete) return;
    try {
      await api(`invites/${toDelete.id}`, { method: "DELETE" });
      toast("success", n.deleted);
      load();
    } catch (err) {
      handleError(err);
    }
    setToDelete(null);
  }

  const copy = (text: string) => navigator.clipboard?.writeText(text).then(() => toast("success", n.copied));
  const first = data?.results[0];
  const days = first ? Math.round((Date.parse(first.expires_at) - Date.parse(first.created_at)) / 86400000) : 0;
  const status = (inv: Invite) =>
    inv.used_at ? <Badge tone="neutral">{n.used}</Badge> : inv.usable ? <Badge tone="success">{n.usable}</Badge> : <Badge tone="warning">{n.expired}</Badge>;

  return (
    <section className="form-section" aria-labelledby="invites-title">
      <h2 id="invites-title">{n.invitesTitle}</h2>
      <p className="muted">{days > 0 ? fill(n.invitesHelp, { days }) : n.invitesHelpShort}</p>
      {can("bot.add_tenantinvite") && (
        <form className="filters" onSubmit={create} noValidate aria-label={n.newInvite}>
          <SelectField
            label={n.store}
            value={store}
            error={storeError || undefined}
            onChange={(e) => {
              setStore(e.target.value);
              setStoreError("");
            }}
          >
            <option value="">{n.chooseStore}</option>
            {stores.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </SelectField>
          <Button type="submit" variant="primary" loading={creating}>
            {n.create}
          </Button>
        </form>
      )}
      <DataTable
        caption={n.invitesCaption}
        t={t.table}
        loading={data === null}
        rows={data?.results ?? []}
        rowKey={(inv) => inv.id}
        columns={[
          { key: "store", header: n.colStore, cell: (inv) => <strong>{inv.store_name}</strong> },
          {
            key: "command",
            header: n.colCommand,
            cell: (inv) => (
              <span className="command">
                <code>{inv.command}</code>
                {inv.usable && (
                  <Button size="sm" variant="ghost" onClick={() => copy(inv.command)} aria-label={`${n.copy}: ${inv.command}`}>
                    {n.copy}
                  </Button>
                )}
              </span>
            ),
          },
          { key: "expires", header: n.colExpires, cell: (inv) => <span className="num">{formatDateTime(inv.expires_at, lang)}</span> },
          {
            key: "status",
            header: n.colStatus,
            cell: (inv) => (
              <span className="stack">
                {status(inv)}
                {inv.used_at && <span className="muted">{fill(n.usedBy, { id: inv.used_by ?? "—", date: formatDateTime(inv.used_at, lang) })}</span>}
              </span>
            ),
          },
        ]}
        actions={
          can("bot.delete_tenantinvite")
            ? (inv) => (
                <Button size="sm" variant="ghost" onClick={() => setToDelete(inv)} aria-label={`${t.actions.delete}: ${inv.code}`}>
                  {t.actions.delete}
                </Button>
              )
            : undefined
        }
        empty={<EmptyState title={n.invitesEmptyTitle} text={n.invitesEmptyText} />}
      />
      {data && <Pagination page={page} pageSize={20} total={data.count} onChange={(p) => set({ ipage: String(p) })} t={t.pagination} />}
      <Modal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={fill(n.deleteTitle, { code: toDelete?.code ?? "" })}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)} autoFocus>
              {t.stores.keep}
            </Button>
            <Button variant="danger" onClick={remove}>
              {n.deleteConfirm}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{n.deleteText}</p>
      </Modal>
    </section>
  );
}

function Linked() {
  const { lang, t, can, handleError } = useSession();
  const n = t.tenants;
  const toast = useToast();
  const { values, set } = useUrlFilters(["tpage"] as const);
  const page = Number(values.tpage) || 1;
  const [data, setData] = useState<Page<Tenant> | null>(null);
  const [toUnlink, setToUnlink] = useState<Tenant | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<Page<Tenant>>(`tenants${query({ page })}`).then(setData).catch(handleError);
  }, [page, handleError]);
  useEffect(load, [load]);

  async function unlink() {
    if (!toUnlink) return;
    setBusy(true);
    try {
      await api(`tenants/${toUnlink.id}/unlink`, { method: "POST" });
      toast("success", n.unlinked);
      load();
    } catch (err) {
      handleError(err);
    }
    setBusy(false);
    setToUnlink(null);
  }

  return (
    <section className="form-section" aria-labelledby="linked-title">
      <h2 id="linked-title">{n.linkedTitle}</h2>
      <DataTable
        caption={n.linkedCaption}
        t={t.table}
        loading={data === null}
        rows={data?.results ?? []}
        rowKey={(tn) => tn.id}
        columns={[
          { key: "store", header: n.colStore, cell: (tn) => <strong>{tn.store_name}</strong> },
          { key: "telegram", header: n.colTelegram, cell: (tn) => <span className="num">{tn.telegram_id}</span> },
          { key: "language", header: n.colLanguage, cell: (tn) => (n.languages as Record<string, string>)[tn.language] ?? "—" },
          { key: "linked", header: n.colLinked, cell: (tn) => <span className="num">{formatDateTime(tn.created_at, lang)}</span> },
          { key: "seen", header: n.colLastSeen, cell: (tn) => <span className="num">{formatDateTime(tn.last_seen, lang)}</span> },
        ]}
        actions={
          can("bot.change_botuser")
            ? (tn) => (
                <Button size="sm" variant="ghost" onClick={() => setToUnlink(tn)} aria-label={`${n.unlink}: ${tn.telegram_id}`}>
                  {n.unlink}
                </Button>
              )
            : undefined
        }
        empty={<EmptyState title={n.linkedEmptyTitle} text={n.linkedEmptyText} />}
      />
      {data && <Pagination page={page} pageSize={20} total={data.count} onChange={(p) => set({ tpage: String(p) })} t={t.pagination} />}
      <Modal
        open={toUnlink !== null}
        onClose={() => setToUnlink(null)}
        title={toUnlink ? fill(n.unlinkTitle, { id: toUnlink.telegram_id, store: toUnlink.store_name }) : ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToUnlink(null)} autoFocus>
              {t.stores.keep}
            </Button>
            <Button variant="danger" loading={busy} onClick={unlink}>
              {n.unlinkConfirm}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{n.unlinkText}</p>
      </Modal>
    </section>
  );
}

export default function TenantsPage() {
  return (
    <Suspense>
      <TenantsView />
    </Suspense>
  );
}
