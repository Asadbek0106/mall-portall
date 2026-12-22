"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { api } from "../lib/api";
import { fromLocalInput, toLocalInput } from "../lib/format";
import { fill } from "../lib/i18n";
import { toneOf } from "../lib/status";
import { bannerStatus, tr, type HomeBanner } from "../lib/types";
import { imageTooBig } from "../lib/uploads";
import { usePageTitle, useSession } from "./Session";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import { Checkbox, TextField } from "./ui/Field";
import { Loading } from "./ui/Loading";
import { useToast } from "./ui/Toast";

type Values = { title_uz: string; title_ru: string; link_url: string; sort_order: string; starts_at: string; ends_at: string; is_published: boolean };
const EMPTY: Values = { title_uz: "", title_ru: "", link_url: "", sort_order: "0", starts_at: "", ends_at: "", is_published: false };

function fromBanner(b: HomeBanner): Values {
  return {
    title_uz: b.title_uz,
    title_ru: b.title_ru ?? "",
    link_url: b.link_url,
    sort_order: String(b.sort_order),
    starts_at: toLocalInput(b.starts_at),
    ends_at: toLocalInput(b.ends_at),
    is_published: b.is_published,
  };
}

/** Create (id = null) or edit a home banner. Dates are optional; an untouched date is not sent back. */
export default function BannerForm({ id }: { id: number | null }) {
  const { lang, t, can, handleError } = useSession();
  const c = t.content;
  const toast = useToast();
  const router = useRouter();
  usePageTitle(id ? c.editBanner : c.newBanner);
  const [banner, setBanner] = useState<HomeBanner | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [initial, setInitial] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(!id);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const editable = can("mallinfo.change_mallinfo");

  useEffect(() => {
    if (!id) return;
    api<HomeBanner>(`banners/${id}`)
      .then((b) => {
        setBanner(b);
        setValues(fromBanner(b));
        setInitial(fromBanner(b));
      })
      .catch((err) => (err?.status === 404 ? setMissing(true) : handleError(err)))
      .finally(() => setReady(true));
  }, [id, handleError]);

  function change<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!values.title_uz.trim()) local.title_uz = t.form.requiredError;
    if (values.starts_at && values.ends_at && values.ends_at <= values.starts_at) local.ends_at = c.datesError;
    if (Object.keys(local).length) {
      setErrors(local);
      toast("danger", t.errors.form);
      return;
    }
    setSaving(true);
    const body: Record<string, unknown> = {
      title_uz: values.title_uz,
      title_ru: values.title_ru || null,
      link_url: values.link_url.trim(),
      sort_order: Number(values.sort_order) || 0,
      is_published: values.is_published,
      starts_at: values.starts_at ? fromLocalInput(values.starts_at) : null,
      ends_at: values.ends_at ? fromLocalInput(values.ends_at) : null,
    };
    if (id && values.starts_at === initial.starts_at) delete body.starts_at;
    if (id && values.ends_at === initial.ends_at) delete body.ends_at;
    try {
      const saved = await api<HomeBanner>(id ? `banners/${id}` : "banners", { method: id ? "PATCH" : "POST", body });
      setErrors({});
      if (id) {
        setBanner(saved);
        setValues(fromBanner(saved));
        setInitial(fromBanner(saved));
        toast("success", c.bannerSaved);
      } else {
        toast("success", c.bannerCreated);
        router.replace(`/${lang}/content/banners/${saved.id}`);
      }
    } catch (err) {
      setErrors(handleError(err));
    }
    setSaving(false);
  }

  if (!ready) return <Loading label={t.table.loading} />;
  const back = (
    <Link className="back-link" href={`/${lang}/content`}>
      ← {c.title}
    </Link>
  );
  if (missing) {
    return (
      <>
        {back}
        <p role="alert">{c.notFound}</p>
      </>
    );
  }
  const err = (key: string) => errors[key] || undefined;

  return (
    <>
      {back}
      <div className="page-head">
        <h1>{banner ? `${c.editBanner}: ${tr(banner, "title", lang)}` : c.newBanner}</h1>
        {banner && <Badge tone={toneOf(bannerStatus(banner))}>{t.status[bannerStatus(banner)]}</Badge>}
      </div>
      <form className="form" onSubmit={submit} noValidate>
        {errors._ && (
          <p className="form-error" role="alert">
            {errors._}
          </p>
        )}
        <fieldset className="panel form-section" disabled={!editable}>
          <div className="form-row">
            <TextField label={c.titleUz} lang="uz" required requiredLabel={t.form.required} value={values.title_uz} error={err("title_uz")} onChange={(e) => change("title_uz", e.target.value)} maxLength={150} />
            <TextField label={c.titleRu} lang="ru" value={values.title_ru} error={err("title_ru")} onChange={(e) => change("title_ru", e.target.value)} maxLength={150} />
          </div>
          <TextField label={c.link} hint={c.linkHint} value={values.link_url} error={err("link_url")} onChange={(e) => change("link_url", e.target.value)} maxLength={300} />
          <div className="form-row">
            <TextField label={c.startsAt} hint={c.datesHint} type="datetime-local" value={values.starts_at} error={err("starts_at")} onChange={(e) => change("starts_at", e.target.value)} />
            <TextField label={c.endsAt} type="datetime-local" value={values.ends_at} error={err("ends_at")} onChange={(e) => change("ends_at", e.target.value)} />
          </div>
          <TextField label={c.order} hint={c.orderHint} type="number" min={0} max={32767} value={values.sort_order} error={err("sort_order")} onChange={(e) => change("sort_order", e.target.value)} />
          <Checkbox label={c.isPublished} checked={values.is_published} onChange={(e) => change("is_published", e.target.checked)} />
        </fieldset>
        {editable && (
          <div className="form-actions">
            <Button type="submit" variant="primary" loading={saving} loadingLabel={t.actions.saving}>
              {id ? c.saveBanner : c.createBanner}
            </Button>
            <Link className="btn btn--ghost" href={`/${lang}/content`}>
              {t.actions.cancel}
            </Link>
          </div>
        )}
      </form>
      <section className="panel form-section" aria-labelledby="image-title">
        <h2 id="image-title">{c.image}</h2>
        {banner ? <BannerImage banner={banner} onChange={setBanner} editable={editable} /> : <p className="muted">{c.imageAfterCreate}</p>}
      </section>
    </>
  );
}

function BannerImage({ banner, onChange, editable }: { banner: HomeBanner; onChange: (b: HomeBanner) => void; editable: boolean }) {
  const { lang, t, handleError } = useSession();
  const c = t.content;
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    if (imageTooBig(file)) {
      setError(t.uploads.tooBig);
      if (input.current) input.current.value = "";
      return;
    }
    setUploading(true);
    setError("");
    const form = new FormData();
    form.append("file", file);
    try {
      onChange(await api<HomeBanner>(`banners/${banner.id}/image`, { method: "POST", form }));
      toast("success", c.uploaded);
    } catch (err) {
      setError(handleError(err).file ?? "");
    }
    if (input.current) input.current.value = "";
    setUploading(false);
  }

  return (
    <>
      {banner.image_url && (
        // eslint-disable-next-line @next/next/no-img-element -- uploaded file, served by Django through /media
        <img className="banner-preview" src={banner.image_url} alt={fill(c.imageAlt, { name: tr(banner, "title", lang) })} />
      )}
      {editable && (
        <div className="field">
          <label className="field__label" htmlFor="banner-image">
            {c.upload}
          </label>
          <input ref={input} id="banner-image" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="banner-image-hint" disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
          <span className="field__hint" id="banner-image-hint">
            {c.imageHint}
          </span>
          {error && (
            <span className="field__error" role="alert">
              {error}
            </span>
          )}
        </div>
      )}
    </>
  );
}
