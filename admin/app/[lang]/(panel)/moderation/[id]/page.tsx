"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { usePageTitle, useSession } from "../../../../../components/Session";
import Badge from "../../../../../components/ui/Badge";
import Button from "../../../../../components/ui/Button";
import { TextArea } from "../../../../../components/ui/Field";
import { Loading } from "../../../../../components/ui/Loading";
import Modal from "../../../../../components/ui/Modal";
import { useToast } from "../../../../../components/ui/Toast";
import { api, ApiError, fieldErrors } from "../../../../../lib/api";
import { formatDateTime, formatValue } from "../../../../../lib/format";
import { fill } from "../../../../../lib/i18n";
import { NOTIFY_EVENT } from "../../../../../lib/notifications";
import { toneOf } from "../../../../../lib/status";
import type { SubmissionDetail } from "../../../../../lib/types";

export default function SubmissionPage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t, can, handleError } = useSession();
  const m = t.moderation;
  const toast = useToast();
  usePageTitle(fill(m.detailTitle, { id }));
  const [sub, setSub] = useState<SubmissionDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState<"" | "approve" | "reject">("");
  const [error, setError] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const load = useCallback(() => {
    api<SubmissionDetail>(`submissions/${id}`)
      .then(setSub)
      .catch((err) => (err instanceof ApiError && err.status === 404 ? setMissing(true) : handleError(err)));
  }, [id, handleError]);
  useEffect(load, [load]);
  const status = sub?.status;
  useEffect(() => {
    if (status && status !== "pending") window.dispatchEvent(new Event(NOTIFY_EVENT)); // decided: the number drops now
  }, [status]);

  // 409 = someone decided first; 400 = the payload no longer fits (nothing was applied). Both shown on the page.
  function failed(err: unknown) {
    if (err instanceof ApiError && err.status === 409) {
      setError(m.conflict);
      load();
    } else if (err instanceof ApiError && err.status === 400 && fieldErrors(err.data)._) {
      setError(fieldErrors(err.data)._);
    } else {
      handleError(err);
    }
  }

  async function approve() {
    setBusy("approve");
    setError("");
    try {
      setSub(await api<SubmissionDetail>(`submissions/${id}/approve`, { method: "POST" }));
      toast("success", m.approved);
    } catch (err) {
      failed(err);
    }
    setBusy("");
  }

  async function reject(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setReasonError(m.rejectRequired);
      document.querySelector<HTMLTextAreaElement>("#reject-form textarea")?.focus();
      return;
    }
    setBusy("reject");
    setError("");
    try {
      setSub(await api<SubmissionDetail>(`submissions/${id}/reject`, { method: "POST", body: { reason: reason.trim() } }));
      toast("success", m.rejected);
      setRejectOpen(false);
      setReason("");
    } catch (err) {
      setRejectOpen(false);
      failed(err);
    }
    setBusy("");
  }

  const back = (
    <Link className="back-link" href={`/${lang}/moderation`}>
      ← {m.title}
    </Link>
  );
  if (missing) {
    return (
      <>
        {back}
        <p role="alert">{m.notFound}</p>
      </>
    );
  }
  if (!sub) return <Loading label={t.table.loading} />;

  const label = (field: string) => (t.fields as Record<string, string>)[field] ?? field;
  const isNew = sub.changes.every((row) => row.old === null || row.old === undefined);
  const pending = sub.status === "pending";
  const mayDecide = pending && can("bot.change_submission");

  return (
    <>
      {back}
      <div className="page-head">
        <h1>
          {fill(m.detailTitle, { id: sub.id })}: {t.kinds[sub.kind]}
        </h1>
        <Badge tone={toneOf(sub.status)}>{t.status[sub.status]}</Badge>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section className="panel form-section">
        <dl className="facts">
          <dt>{m.store}</dt>
          <dd>{sub.store_name}</dd>
          <dt>{m.colSource}</dt>
          <dd>{m.source[sub.source]}</dd>
          <dt>{m.sentAt}</dt>
          <dd>{formatDateTime(sub.created_at, lang)}</dd>
          {sub.reviewed_at && (
            <>
              <dt>{m.reviewedBy}</dt>
              <dd>{sub.reviewed_by ?? "—"}</dd>
              <dt>{m.reviewedAt}</dt>
              <dd>{formatDateTime(sub.reviewed_at, lang)}</dd>
            </>
          )}
          {sub.review_note && (
            <>
              <dt>{m.note}</dt>
              <dd>{sub.review_note}</dd>
            </>
          )}
        </dl>
      </section>
      {isNew && <p className="note">{m.noOld}</p>}
      {!sub.before_saved && !isNew && <p className="note">{m.beforeNotSaved}</p>}
      <div className="table-wrap">
        <table className="data-table compare">
          <caption className="visually-hidden">{m.compareCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{m.field}</th>
              <th scope="col">{m.old}</th>
              <th scope="col">{m.new}</th>
            </tr>
          </thead>
          <tbody>
            {sub.changes.map((row) => (
              <tr key={row.field}>
                <th scope="row">{label(row.field)}</th>
                <td>{formatValue(row.old, lang, m.yes, m.no)}</td>
                <td className={row.old !== row.new ? "compare__new" : undefined}>{formatValue(row.new, lang, m.yes, m.no)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {mayDecide && (
        <div className="form-actions">
          <Button variant="primary" loading={busy === "approve"} disabled={busy !== ""} onClick={approve}>
            {m.approve}
          </Button>
          <Button variant="danger" disabled={busy !== ""} onClick={() => setRejectOpen(true)}>
            {m.reject}
          </Button>
        </div>
      )}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={m.rejectTitle}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>
              {t.actions.cancel}
            </Button>
            <Button variant="danger" type="submit" form="reject-form" loading={busy === "reject"}>
              {m.rejectConfirm}
            </Button>
          </>
        }
      >
        <form id="reject-form" className="form" onSubmit={reject} noValidate>
          <TextArea
            label={m.rejectReason}
            hint={m.rejectHint}
            required
            requiredLabel={t.form.required}
            rows={3}
            maxLength={200}
            autoFocus
            value={reason}
            error={reasonError || undefined}
            onChange={(e) => {
              setReason(e.target.value);
              setReasonError("");
            }}
          />
        </form>
      </Modal>
    </>
  );
}
