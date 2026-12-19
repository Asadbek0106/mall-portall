"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import DemoBadge from "../../../../components/DemoBadge";
import { usePageTitle, useSession } from "../../../../components/Session";
import Badge from "../../../../components/ui/Badge";
import Button from "../../../../components/ui/Button";
import DataTable from "../../../../components/ui/DataTable";
import EmptyState from "../../../../components/ui/EmptyState";
import { TextArea, TextField } from "../../../../components/ui/Field";
import { Loading } from "../../../../components/ui/Loading";
import Modal from "../../../../components/ui/Modal";
import { useToast } from "../../../../components/ui/Toast";
import { api, ApiError } from "../../../../lib/api";
import { formatDate } from "../../../../lib/format";
import { fill } from "../../../../lib/i18n";
import { toneOf } from "../../../../lib/status";
import { bannerStatus, tr, type HomeBanner, type MallInfo } from "../../../../lib/types";

const EMPTY: MallInfo = {
  name: "", address_uz: "", address_ru: "", working_hours_uz: "", working_hours_ru: "", phone: "", telegram: "",
  about_uz: "", about_ru: "", video_url: "", privacy_uz: "", privacy_ru: "",
};

export default function ContentPage() {
  const { t } = useSession();
  usePageTitle(t.content.title);
  return (
    <>
      <div className="page-head">
        <h1>{t.content.title}</h1>
      </div>
      <MallForm />
      <Banners />
    </>
  );
}

function MallForm() {
  const { t, can, handleError } = useSession();
  const c = t.content;
  const toast = useToast();
  const [values, setValues] = useState<MallInfo | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const editable = can("mallinfo.change_mallinfo");

  useEffect(() => {
    api<MallInfo>("mall")
      .then((m) => setValues({ ...EMPTY, ...Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v ?? ""])) }))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setIsNew(true);
          setValues(EMPTY);
        } else handleError(err);
      });
  }, [handleError]);

  function change(key: keyof MallInfo, value: string) {
    setValues((v) => (v ? { ...v, [key]: value } : v));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!values) return;
    setSaving(true);
    // An empty translation is stored as NULL (modeltranslation), so empty optional texts go as null.
    const body = { ...values, address_ru: values.address_ru || null, working_hours_ru: values.working_hours_ru || null, about_uz: values.about_uz || null, about_ru: values.about_ru || null, privacy_uz: values.privacy_uz || null, privacy_ru: values.privacy_ru || null };
    try {
      await api<MallInfo>("mall", { method: "PATCH", body });
      setErrors({});
      setIsNew(false);
      toast("success", c.mallSaved);
    } catch (err) {
      setErrors(handleError(err));
    }
    setSaving(false);
  }

  if (!values) return <Loading label={t.table.loading} />;
  const err = (key: string) => errors[key] || undefined;
  const v = (key: Exclude<keyof MallInfo, "is_demo">) => values[key] ?? "";

  return (
    <form className="panel form form-section" onSubmit={submit} noValidate aria-labelledby="mall-title">
      <h2 id="mall-title">{c.mallTitle}</h2>
      <p className="note">{c.mallNote}</p>
      {isNew && <p className="muted">{c.mallEmpty}</p>}
      {values?.is_demo && (
        <p className="note">
          <DemoBadge /> {t.demo.mallNotice}
        </p>
      )}
      {errors._ && (
        <p className="form-error" role="alert">
          {errors._}
        </p>
      )}
      <fieldset className="form-section" disabled={!editable} style={{ border: 0, padding: 0, margin: 0 }}>
        <TextField label={c.name} required requiredLabel={t.form.required} value={v("name")} error={err("name")} onChange={(e) => change("name", e.target.value)} maxLength={100} />
        <div className="form-row">
          <TextField label={`${c.address} (uz)`} lang="uz" required requiredLabel={t.form.required} value={v("address_uz")} error={err("address_uz")} onChange={(e) => change("address_uz", e.target.value)} maxLength={200} />
          <TextField label={`${c.address} (ru)`} lang="ru" value={v("address_ru")} error={err("address_ru")} onChange={(e) => change("address_ru", e.target.value)} maxLength={200} />
        </div>
        <div className="form-row">
          <TextField label={`${c.hours} (uz)`} lang="uz" required requiredLabel={t.form.required} value={v("working_hours_uz")} error={err("working_hours_uz")} onChange={(e) => change("working_hours_uz", e.target.value)} maxLength={100} />
          <TextField label={`${c.hours} (ru)`} lang="ru" value={v("working_hours_ru")} error={err("working_hours_ru")} onChange={(e) => change("working_hours_ru", e.target.value)} maxLength={100} />
        </div>
        <div className="form-row">
          <TextField label={c.phone} hint={c.phoneHint} type="tel" value={v("phone")} error={err("phone")} onChange={(e) => change("phone", e.target.value)} maxLength={25} />
          <TextField label={c.telegram} hint={c.telegramHint} value={v("telegram")} error={err("telegram")} onChange={(e) => change("telegram", e.target.value.replace(/^@/, ""))} maxLength={32} />
        </div>
        <div className="form-row">
          <TextArea label={`${c.about} (uz)`} lang="uz" rows={5} value={v("about_uz")} error={err("about_uz")} onChange={(e) => change("about_uz", e.target.value)} />
          <TextArea label={`${c.about} (ru)`} lang="ru" rows={5} value={v("about_ru")} error={err("about_ru")} onChange={(e) => change("about_ru", e.target.value)} />
        </div>
        <TextField label={c.video} hint={c.videoHint} type="url" value={v("video_url")} error={err("video_url")} onChange={(e) => change("video_url", e.target.value)} maxLength={200} />
        <p className="field__hint">{c.privacyHint}</p>
        <div className="form-row">
          <TextArea label={`${c.privacy} (uz)`} lang="uz" rows={6} value={v("privacy_uz")} error={err("privacy_uz")} onChange={(e) => change("privacy_uz", e.target.value)} />
          <TextArea label={`${c.privacy} (ru)`} lang="ru" rows={6} value={v("privacy_ru")} error={err("privacy_ru")} onChange={(e) => change("privacy_ru", e.target.value)} />
        </div>
      </fieldset>
      {editable && (
        <div>
          <Button type="submit" variant="primary" loading={saving} loadingLabel={t.actions.saving}>
            {c.saveMall}
          </Button>
        </div>
      )}
    </form>
  );
}

function Banners() {
  const { lang, t, can, handleError } = useSession();
  const c = t.content;
  const toast = useToast();
  const [banners, setBanners] = useState<HomeBanner[] | null>(null);
  const [toDelete, setToDelete] = useState<HomeBanner | null>(null);
  const [deleting, setDeleting] = useState(false);
  const editable = can("mallinfo.change_mallinfo");

  useEffect(() => {
    api<HomeBanner[]>("banners").then(setBanners).catch(handleError);
  }, [handleError]);

  async function remove() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`banners/${toDelete.id}`, { method: "DELETE" });
      setBanners((all) => (all ?? []).filter((b) => b.id !== toDelete.id));
      toast("success", c.deleted);
      setToDelete(null);
    } catch (err) {
      handleError(err);
    }
    setDeleting(false);
  }

  const dates = (b: HomeBanner) => (b.starts_at || b.ends_at ? `${formatDate(b.starts_at, lang)} – ${formatDate(b.ends_at, lang)}` : c.always);

  return (
    <section className="form-section" aria-labelledby="banners-title">
      <div className="page-head">
        <h2 id="banners-title">{c.bannersTitle}</h2>
        {editable && (
          <Link className="btn btn--primary" href={`/${lang}/content/banners/new`}>
            {c.addBanner}
          </Link>
        )}
      </div>
      <DataTable
        caption={c.bannersCaption}
        t={t.table}
        loading={banners === null}
        rows={banners ?? []}
        rowKey={(b) => b.id}
        columns={[
          {
            key: "title",
            header: c.colBanner,
            cell: (b) => (
              <span className="banner-cell">
                {b.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- uploaded file through /media
                  <img src={b.image_url} alt="" width={64} height={36} />
                ) : (
                  <span className="banner-cell__none muted">{c.noImage}</span>
                )}
                <Link href={`/${lang}/content/banners/${b.id}`}>
                  <strong>{tr(b, "title", lang)}</strong>
                </Link>
              </span>
            ),
          },
          { key: "order", header: c.colOrder, cell: (b) => <span className="num">{b.sort_order}</span> },
          { key: "dates", header: c.colDates, cell: (b) => <span className="num">{dates(b)}</span> },
          {
            key: "status",
            header: c.colStatus,
            cell: (b) => <Badge tone={toneOf(bannerStatus(b))}>{t.status[bannerStatus(b)]}</Badge>,
          },
        ]}
        actions={(b) => (
          <>
            <Link className="btn btn--ghost btn--sm" href={`/${lang}/content/banners/${b.id}`}>
              {t.actions.edit}
            </Link>
            {editable && (
              <Button size="sm" variant="ghost" onClick={() => setToDelete(b)} aria-label={`${t.actions.delete}: ${tr(b, "title", lang)}`}>
                {t.actions.delete}
              </Button>
            )}
          </>
        )}
        empty={<EmptyState title={c.bannersEmptyTitle} text={c.bannersEmptyText} />}
      />
      <Modal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={fill(c.deleteTitle, { name: toDelete ? tr(toDelete, "title", lang) : "" })}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)} autoFocus>
              {t.stores.keep}
            </Button>
            <Button variant="danger" loading={deleting} onClick={remove}>
              {c.deleteConfirm}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{c.deleteText}</p>
      </Modal>
    </section>
  );
}
