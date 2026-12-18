"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";

import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import Pagination from "../../../../components/ui/Pagination";
import { api, query, type Page } from "../../../../lib/api";
import { formatDateTime } from "../../../../lib/format";
import type { PanelUserRow } from "../../../../lib/types";
import { useUrlFilters } from "../../../../lib/useUrlFilters";

function UserList() {
  const { me, lang, t, handleError } = useSession();
  const u = t.users;
  usePageTitle(u.title);
  const { values, set } = useUrlFilters(["page"] as const);
  const page = Number(values.page) || 1;
  const [data, setData] = useState<Page<PanelUserRow> | null>(null);

  useEffect(() => {
    api<Page<PanelUserRow>>(`users${query({ page })}`).then(setData).catch(handleError);
  }, [page, handleError]);

  const name = (row: PanelUserRow) => [row.first_name, row.last_name].filter(Boolean).join(" ");

  return (
    <>
      <div className="page-head">
        <h1>{u.title}</h1>
        <Link className="btn btn--primary" href={`/${lang}/users/new`}>
          {u.add}
        </Link>
      </div>
      <p className="muted">{u.intro}</p>
      <DataTable
        caption={u.caption}
        t={t.table}
        loading={data === null}
        rows={data?.results ?? []}
        rowKey={(row) => row.id}
        columns={[
          {
            key: "user",
            header: u.colUser,
            cell: (row) => (
              <span className="stack">
                <Link href={`/${lang}/users/${row.id}`}>
                  <strong>{row.username}</strong>
                </Link>
                {(name(row) || row.id === me.id) && (
                  <span className="muted">
                    {name(row)}
                    {row.id === me.id && ` (${u.you})`}
                  </span>
                )}
              </span>
            ),
          },
          { key: "role", header: u.colRole, cell: (row) => (row.role ? t.shell.roles[row.role] : "—") },
          { key: "2fa", header: u.col2fa, cell: (row) => <Badge tone={row.otp_configured ? "success" : "warning"}>{row.otp_configured ? u.on : u.off}</Badge> },
          { key: "login", header: u.colLastLogin, cell: (row) => <span className="num">{row.last_login ? formatDateTime(row.last_login, lang) : u.never}</span> },
          { key: "status", header: u.colStatus, cell: (row) => <Badge tone={row.is_active ? "success" : "danger"}>{row.is_active ? u.active : u.blocked}</Badge> },
        ]}
        actions={(row) => (
          <Link className="btn btn--ghost btn--sm" href={`/${lang}/users/${row.id}`} aria-label={`${t.actions.edit}: ${row.username}`}>
            {t.actions.edit}
          </Link>
        )}
        empty={<EmptyState title={u.emptyTitle} text={u.emptyText} />}
      />
      {data && <Pagination page={page} pageSize={20} total={data.count} onChange={(p) => set({ page: String(p) })} t={t.pagination} />}
    </>
  );
}

export default function UsersPage() {
  return (
    <Suspense>
      <UserList />
    </Suspense>
  );
}
