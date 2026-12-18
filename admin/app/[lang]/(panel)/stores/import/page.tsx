"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";

import { usePageTitle, useSession } from "../../../../../components/Session";
import Badge from "../../../../../components/ui/Badge";
import Button from "../../../../../components/ui/Button";
import DataTable from "../../../../../components/ui/DataTable";
import { useToast } from "../../../../../components/ui/Toast";
import { api, ApiError } from "../../../../../lib/api";
import { fill } from "../../../../../lib/i18n";
import { cellErrorText, fileErrorText, IMPORT_COLUMNS, templateCsv, type ImportResult, type ImportRow } from "../../../../../lib/storeImport";
import type { Tone } from "../../../../../lib/status";

const TONE: Record<ImportRow["action"], Tone> = { create: "success", update: "info", unchanged: "neutral" };

/** CSV/Excel store import: check first (nothing is saved), then save every row or none (TZ 8). */
export default function StoreImportPage() {
  const { t, lang, can, handleError } = useSession();
  const m = t.storeImport;
  usePageTitle(m.title);
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState<"" | "check" | "apply">("");
  const allowed = can("catalog.add_store") && can("catalog.change_store");

  async function send(apply: boolean) {
    if (!file) return;
    setBusy(apply ? "apply" : "check");
    setFileError("");
    const form = new FormData();
    form.append("file", file);
    form.append("apply", apply ? "true" : "false");
    try {
      const answer = await api<ImportResult>("stores/import", { method: "POST", form });
      setResult(answer);
      if (answer.applied) {
        toast("success", fill(m.applied, { create: answer.summary.create, update: answer.summary.update }));
        setFile(null);
        if (input.current) input.current.value = "";
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && typeof err.data.file_error === "string") {
        setResult(null);
        setFileError(fileErrorText(err.data.file_error, m));
      } else if (err instanceof ApiError && err.status === 400 && Array.isArray(err.data.rows)) {
        setResult(err.data as unknown as ImportResult); // the file changed between check and save: show why
      } else {
        handleError(err);
      }
    }
    setBusy("");
  }

  function check(e: FormEvent) {
    e.preventDefault();
    send(false);
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "stores-template.csv" });
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!allowed) return <p className="muted">{t.errors.forbidden}</p>;

  const s = result?.summary;
  const toSave = s ? s.create + s.update : 0;
  const canApply = !!result && !result.applied && s?.invalid === 0 && toSave > 0 && !!file;

  return (
    <>
      <div className="page-head">
        <h1>{m.title}</h1>
        <Link className="btn btn--ghost" href={`/${lang}/stores`}>
          {m.back}
        </Link>
      </div>
      <section className="panel form-section" aria-labelledby="import-rules">
        <h2 id="import-rules">{m.rulesTitle}</h2>
        <ul className="rules">
          {m.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <p className="muted">
          {m.columns}: <code>{IMPORT_COLUMNS.join(", ")}</code>
        </p>
        <Button variant="ghost" onClick={downloadTemplate}>
          {m.template}
        </Button>
      </section>
      <form className="panel form-section" onSubmit={check} noValidate>
        <h2>{m.step1}</h2>
        <div className="field">
          <label htmlFor="import-file">{m.file}</label>
          <input
            ref={input}
            id="import-file"
            type="file"
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            aria-describedby={fileError ? "import-file-error" : "import-file-hint"}
            aria-invalid={!!fileError}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setResult(null);
              setFileError("");
            }}
          />
          <span id="import-file-hint" className="field__hint">{m.fileHint}</span>
          {fileError && (
            <span id="import-file-error" className="field__error" role="alert">
              {fileError}
            </span>
          )}
        </div>
        <div className="form-actions">
          <Button type="submit" variant="primary" disabled={!file} loading={busy === "check"} loadingLabel={m.checking}>
            {m.check}
          </Button>
        </div>
      </form>
      {result && s && (
        <section className="panel form-section" aria-labelledby="import-preview" aria-live="polite">
          <h2 id="import-preview">{result.applied ? m.doneTitle : m.step2}</h2>
          <p className="import-summary">
            <Badge tone="success">{fill(m.sumCreate, { n: s.create })}</Badge>
            <Badge tone="info">{fill(m.sumUpdate, { n: s.update })}</Badge>
            <Badge tone="neutral">{fill(m.sumUnchanged, { n: s.unchanged })}</Badge>
            {s.invalid > 0 && <Badge tone="danger">{fill(m.sumInvalid, { n: s.invalid })}</Badge>}
          </p>
          {!result.applied && <p>{s.invalid > 0 ? m.fixFirst : toSave === 0 ? m.nothing : m.ready}</p>}
          <DataTable
            caption={m.caption}
            t={t.table}
            rows={result.rows}
            rowKey={(r) => r.row}
            columns={[
              { key: "row", header: m.colRow, numeric: true, cell: (r) => r.row },
              { key: "slug", header: "slug", cell: (r) => <code>{r.slug || "—"}</code> },
              { key: "name", header: m.colName, cell: (r) => r.name || "—" },
              {
                key: "action",
                header: m.colAction,
                cell: (r) => (Object.keys(r.errors).length ? <Badge tone="danger">{m.actions.invalid}</Badge> : <Badge tone={TONE[r.action]}>{m.actions[r.action]}</Badge>),
              },
              {
                key: "details",
                header: m.colDetails,
                cell: (r) =>
                  Object.keys(r.errors).length ? (
                    <ul className="import-errors">
                      {Object.entries(r.errors).map(([field, value]) => (
                        <li key={field}>
                          <code>{field}</code>: {cellErrorText(value, m)}
                        </li>
                      ))}
                    </ul>
                  ) : r.changes.length ? (
                    <code>{r.changes.join(", ")}</code>
                  ) : (
                    "—"
                  ),
              },
            ]}
          />
          {canApply && (
            <div className="form-actions">
              <Button variant="primary" onClick={() => send(true)} loading={busy === "apply"} loadingLabel={t.actions.saving}>
                {fill(m.apply, { n: toSave })}
              </Button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
