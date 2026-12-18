"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { usePageTitle, useSession } from "../../../../components/Session";
import Button from "../../../../components/ui/Button";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { TextField } from "../../../../components/ui/Field";
import { useToast } from "../../../../components/ui/Toast";
import { api } from "../../../../lib/api";
import type { Category } from "../../../../lib/types";

type Values = { slug: string; name_uz: string; name_ru: string; sort_order: string };
const EMPTY: Values = { slug: "", name_uz: "", name_ru: "", sort_order: "0" };

/** Store categories (TZ 3, PRD F6). No delete: stores point to them; the API has no delete either. */
export default function CategoriesPage() {
  const { t, can, handleError } = useSession();
  const c = t.categories;
  usePageTitle(c.title);
  const toast = useToast();
  const [rows, setRows] = useState<Category[] | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const canAdd = can("catalog.add_category");
  const canChange = can("catalog.change_category");
  const showForm = editing ? canChange : canAdd;

  const load = useCallback(() => {
    api<Category[]>("categories").then(setRows).catch(handleError);
  }, [handleError]);
  useEffect(load, [load]);

  function edit(row: Category | null) {
    setEditing(row);
    setErrors({});
    setValues(row ? { slug: row.slug, name_uz: row.name_uz, name_ru: row.name_ru ?? "", sort_order: String(row.sort_order) } : EMPTY);
    if (row) document.getElementById("category-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function change(key: keyof Values, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    // An empty translation is stored as NULL (modeltranslation).
    const body = { ...values, name_ru: values.name_ru || null, sort_order: Number(values.sort_order) || 0 };
    try {
      await api<Category>(editing ? `categories/${editing.id}` : "categories", { method: editing ? "PATCH" : "POST", body });
      toast("success", editing ? c.saved : c.created);
      edit(null);
      load();
    } catch (err) {
      setErrors(handleError(err));
    }
    setSaving(false);
  }

  const err = (key: string) => errors[key] || undefined;

  return (
    <>
      <div className="page-head">
        <h1>{c.title}</h1>
      </div>
      <p className="muted">{c.intro}</p>
      {showForm && (
        <form id="category-form" className="panel form-section" onSubmit={submit} noValidate>
          <h2>{editing ? `${c.editTitle}: ${editing.name_uz}` : c.newTitle}</h2>
          {errors._ && (
            <p className="form-error" role="alert">
              {errors._}
            </p>
          )}
          <div className="form-row">
            <TextField label={c.nameUz} required requiredLabel={t.form.required} value={values.name_uz} error={err("name_uz")} onChange={(e) => change("name_uz", e.target.value)} maxLength={60} />
            <TextField label={c.nameRu} value={values.name_ru} error={err("name_ru")} onChange={(e) => change("name_ru", e.target.value)} maxLength={60} />
          </div>
          <div className="form-row">
            <TextField label={c.slug} hint={c.slugHint} required requiredLabel={t.form.required} value={values.slug} error={err("slug")} onChange={(e) => change("slug", e.target.value.trim().toLowerCase())} maxLength={50} />
            <TextField label={c.sortOrder} hint={c.sortHint} type="number" min={0} value={values.sort_order} error={err("sort_order")} onChange={(e) => change("sort_order", e.target.value)} />
          </div>
          <div className="form-actions">
            <Button type="submit" variant="primary" loading={saving} loadingLabel={t.actions.saving}>
              {editing ? c.save : c.create}
            </Button>
            {editing && (
              <Button variant="ghost" onClick={() => edit(null)}>
                {t.actions.cancel}
              </Button>
            )}
          </div>
        </form>
      )}
      <DataTable
        caption={c.caption}
        t={t.table}
        loading={rows === null}
        rows={rows ?? []}
        rowKey={(row) => row.id}
        columns={[
          { key: "name", header: c.colName, cell: (row) => <strong>{row.name_uz}</strong> },
          { key: "ru", header: c.colNameRu, cell: (row) => row.name_ru || "—" },
          { key: "slug", header: c.colSlug, cell: (row) => <code>{row.slug}</code> },
          { key: "order", header: c.colOrder, numeric: true, cell: (row) => row.sort_order },
        ]}
        actions={
          canChange
            ? (row) => (
                <Button variant="ghost" onClick={() => edit(row)} aria-label={`${c.edit}: ${row.name_uz}`}>
                  {c.edit}
                </Button>
              )
            : undefined
        }
        empty={<EmptyState title={c.emptyTitle} text={c.emptyText} />}
      />
    </>
  );
}
