"use client";

import type { ReactNode } from "react";

import { Skeleton } from "./Loading";

export type Column<Row> = {
  key: string;
  header: string;
  cell: (row: Row) => ReactNode;
  /** Numbers align right and use equal-width digits. */
  numeric?: boolean;
  sortable?: boolean;
};

export type Sort = { key: string; dir: "asc" | "desc" } | null;

type Props<Row> = {
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string | number;
  sort?: Sort;
  onSort?: (sort: Sort) => void;
  loading?: boolean;
  /** Shown instead of the body when there are no rows (an EmptyState). */
  empty?: ReactNode;
  actions?: (row: Row) => ReactNode;
  t: { sortAsc: string; sortDesc: string; actions: string; loading: string };
};

/**
 * The admin's list view. Sorting is done by the caller (usually the API), the table only shows and asks.
 * Headers are real <th scope="col"> with aria-sort; on phones (≤640px) each row turns into a card.
 */
export default function DataTable<Row>({ caption, columns, rows, rowKey, sort, onSort, loading, empty, actions, t }: Props<Row>) {
  function nextSort(key: string): Sort {
    if (sort?.key !== key) return { key, dir: "asc" };
    return sort.dir === "asc" ? { key, dir: "desc" } : null;
  }
  const colCount = columns.length + (actions ? 1 : 0);
  return (
    <div className="table-wrap">
      <table className="data-table data-table--stack" aria-busy={loading || undefined}>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((col) => {
              const current = sort?.key === col.key ? sort.dir : null;
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={col.numeric ? "num" : undefined}
                  aria-sort={current === "asc" ? "ascending" : current === "desc" ? "descending" : undefined}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      className="sort-btn"
                      onClick={() => onSort(nextSort(col.key))}
                      title={current === "asc" ? t.sortDesc : t.sortAsc}
                    >
                      {col.header}
                      <span aria-hidden="true">{current === "asc" ? "▲" : current === "desc" ? "▼" : "↕"}</span>
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
            {actions && (
              <th scope="col" className="num">
                <span className="visually-hidden">{t.actions}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 4 }, (_, i) => (
              <tr key={`loading-${i}`}>
                {Array.from({ length: colCount }, (_, j) => (
                  <td key={j}>
                    <Skeleton width={j === 0 ? "70%" : "45%"} />
                  </td>
                ))}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={colCount}>{empty}</td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((col) => (
                  <td key={col.key} data-label={col.header} className={col.numeric ? "num" : undefined}>
                    {col.cell(row)}
                  </td>
                ))}
                {actions && <td className="cell-actions">{actions(row)}</td>}
              </tr>
            ))
          )}
        </tbody>
      </table>
      {loading && (
        <p className="visually-hidden" role="status">
          {t.loading}
        </p>
      )}
    </div>
  );
}
