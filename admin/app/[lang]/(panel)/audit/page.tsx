"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";

import { usePageTitle, useSession } from "../../../../components/Session";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { SelectField, TextField } from "../../../../components/ui/Field";
import FilterBar from "../../../../components/ui/FilterBar";
import Pagination from "../../../../components/ui/Pagination";
import { api, apiAll, query, type Page } from "../../../../lib/api";
import { formatDateTime, formatValue } from "../../../../lib/format";
import { fill } from "../../../../lib/i18n";
import type { PanelUserRow } from "../../../../lib/types";
import { useUrlFilters } from "../../../../lib/useUrlFilters";

type Entry = {
  id: number;
  created_at: string;
  user: number | null;
  username: string;
  action: string;
  object_type: string;
  object_id: string;
  object_repr: string;
  changes: Record<string, [unknown, unknown]>;
};

const KEYS = ["user", "action", "object_type", "from", "to", "page"] as const;
const ACTIONS = ["create", "update", "delete", "approve", "reject", "upload", "login", "logout", "otp", "password"];

/** Where an entry's object lives in this panel (only sections that exist and the user can open). */
function objectHref(e: Entry, lang: string, can: (p: string) => boolean): string | null {
  if (!e.object_id) return null;
  const pages: Record<string, [string, string]> = {
    "catalog.store": [`/stores/${e.object_id}`, "catalog.view_store"],
    "catalog.floor": [`/floors/${e.object_id}`, "catalog.view_floor"],
    "promotions.promotion": [`/promotions/${e.object_id}`, "promotions.view_promotion"],
    "bot.submission": [`/moderation/${e.object_id}`, "bot.view_submission"],
    "mallinfo.homebanner": [`/content/banners/${e.object_id}`, "mallinfo.view_mallinfo"],
    "auth.user": [`/users/${e.object_id}`, "auth.view_user"],
  };
  const page = pages[e.object_type];
  return page && can(page[1]) && e.action !== "delete" ? `/${lang}${page[0]}` : null;
}

function AuditList() {
  const { lang, t, can, handleError } = useSession();
  const a = t.audit;
  usePageTitle(a.title);
  const { values, set } = useUrlFilters(KEYS);
  const page = Number(values.page) || 1;
  const [data, setData] = useState<Page<Entry> | null>(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<PanelUserRow[]>([]);
  const canUsers = can("auth.view_user"); // only the superadmin can list users, so only they get the user filter

  useEffect(() => {
    if (canUsers) apiAll<PanelUserRow>("users").then(setUsers).catch(handleError);
  }, [canUsers, handleError]);

  useEffect(() => {
    setLoading(true);
    api<Page<Entry>>(`audit${query({ ...values, page })}`)
      .then(setData)
      .catch(handleError)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.user, values.action, values.object_type, values.from, values.to, page, handleError]);

  const filtered = Boolean(values.user || values.action || values.object_type || values.from || values.to);
  // Shared form labels first; audit-only names (users, banners, invites...) fill the gaps.
  const labels: Record<string, string> = { ...a.fields, ...t.fields };
  const yes = t.moderation.yes;
  const no = t.moderation.no;

  return (
    <>
      <div className="page-head">
        <h1>{a.title}</h1>
      </div>
      <p className="muted">{a.intro}</p>
      <FilterBar label={a.title} active={filtered} resetLabel={t.actions.reset} onReset={() => set({ user: "", action: "", object_type: "", from: "", to: "" })}>
        {canUsers && (
          <SelectField label={a.user} value={values.user} onChange={(e) => set({ user: e.target.value })}>
            <option value="">{a.all}</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username}
              </option>
            ))}
          </SelectField>
        )}
        <SelectField label={a.action} value={values.action} onChange={(e) => set({ action: e.target.value })}>
          <option value="">{a.all}</option>
          {ACTIONS.map((act) => (
            <option key={act} value={act}>
              {(a.actions as Record<string, string>)[act]}
            </option>
          ))}
        </SelectField>
        <SelectField label={a.objectType} value={values.object_type} onChange={(e) => set({ object_type: e.target.value })}>
          <option value="">{a.all}</option>
          {/* Text keys use "_" (a "." would split the key path); the API wants "app.model". */}
          {Object.entries(a.types).map(([key, label]) => (
            <option key={key} value={key.replace("_", ".")}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField label={a.from} type="date" value={values.from} max={values.to || undefined} onChange={(e) => set({ from: e.target.value })} />
        <TextField label={a.to} type="date" value={values.to} min={values.from || undefined} onChange={(e) => set({ to: e.target.value })} />
      </FilterBar>
      <DataTable
        caption={a.caption}
        t={t.table}
        loading={loading && !data}
        rows={data?.results ?? []}
        rowKey={(e) => e.id}
        columns={[
          { key: "when", header: a.colWhen, cell: (e) => <span className="num">{formatDateTime(e.created_at, lang)}</span> },
          {
            key: "user",
            header: a.colUser,
            cell: (e) => (e.user === null && e.username ? fill(a.deletedUser, { name: e.username }) : e.username || a.system),
          },
          { key: "action", header: a.colAction, cell: (e) => (a.actions as Record<string, string>)[e.action] ?? e.action },
          {
            key: "object",
            header: a.colObject,
            cell: (e) => {
              const href = objectHref(e, lang, can);
              const type = (a.types as Record<string, string>)[e.object_type.replace(".", "_")] ?? e.object_type;
              return (
                <span className="stack">
                  <span className="muted">{type}</span>
                  {href ? <Link href={href}>{e.object_repr || `#${e.object_id}`}</Link> : <span>{e.object_repr || (e.object_id ? `#${e.object_id}` : "—")}</span>}
                </span>
              );
            },
          },
          {
            key: "changes",
            header: a.colChanges,
            cell: (e) => {
              const rows = Object.entries(e.changes ?? {});
              if (rows.length === 0) return a.noChanges;
              return (
                <details className="changes">
                  <summary>{fill(a.showChanges, { n: rows.length })}</summary>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">{a.field}</th>
                        <th scope="col">{a.old}</th>
                        <th scope="col">{a.new}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(([field, pair]) => (
                        <tr key={field}>
                          <th scope="row">{labels[field] ?? field}</th>
                          <td>{formatValue(Array.isArray(pair) ? pair[0] : null, lang, yes, no)}</td>
                          <td>{formatValue(Array.isArray(pair) ? pair[1] : pair, lang, yes, no)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              );
            },
          },
        ]}
        empty={<EmptyState title={a.emptyTitle} text={a.emptyText} />}
      />
      {data && <Pagination page={page} pageSize={20} total={data.count} onChange={(p) => set({ page: String(p) })} t={t.pagination} />}
    </>
  );
}

export default function AuditPage() {
  return (
    <Suspense>
      <AuditList />
    </Suspense>
  );
}
