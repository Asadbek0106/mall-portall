"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { api, apiAll } from "../lib/api";
import { fromLocalInput, toLocalInput } from "../lib/format";
import { fill } from "../lib/i18n";
import { toneOf } from "../lib/status";
import { tr, type Promotion, type Store } from "../lib/types";
import { imageTooBig } from "../lib/uploads";
import DemoBadge from "./DemoBadge";
import { usePageTitle, useSession } from "./Session";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import { Checkbox, SelectField, TextArea, TextField } from "./ui/Field";
import { Loading } from "./ui/Loading";
import { useToast } from "./ui/Toast";

type Values = {
  title_uz: string;
  title_ru: string;
  conditions_uz: string;
  conditions_ru: string;
  starts_at: string;
  ends_at: string;
  store: string;
  banner_url: string;
  is_published: boolean;
};

const EMPTY: Values = { title_uz: "", title_ru: "", conditions_uz: "", conditions_ru: "", starts_at: "", ends_at: "", store: "", banner_url: "", is_published: false };

function fromPromotion(p: Promotion): Values {
  return {
    title_uz: p.title_uz,
    title_ru: p.title_ru ?? "",
    conditions_uz: p.conditions_uz ?? "",
    conditions_ru: p.conditions_ru ?? "",
    starts_at: toLocalInput(p.starts_at),
    ends_at: toLocalInput(p.ends_at),
    store: p.store ? String(p.store) : "",
    banner_url: p.banner_url,
    is_published: p.is_published,
  };
}

/** Create (id = null) or edit a promotion. Times are entered in Tashkent time. */
export default function PromotionForm({ id }: { id: number | null }) {
  const { lang, t, can, handleError } = useSession();
  const p = t.promotions;
  const toast = useToast();
  const router = useRouter();
  usePageTitle(id ? p.editTitle : p.newTitle);
  const [promo, setPromo] = useState<Promotion | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  // What the form showed when loaded: a date input keeps minutes only, so an untouched date is not sent back
  // (otherwise saving would cut 23:59:59 to 23:59:00 and log a change nobody made).
  const [initial, setInitial] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stores, setStores] = useState<Store[]>([]);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const editable = can(id ? "promotions.change_promotion" : "promotions.add_promotion");

  useEffect(() => {
    Promise.all([apiAll<Store>("stores"), id ? api<Promotion>(`promotions/${id}`) : Promise.resolve(null)])
      .then(([st, pr]) => {
        setStores(st);
        if (pr) {
          setPromo(pr);
          setValues(fromPromotion(pr));
          setInitial(fromPromotion(pr));
        }
        setReady(true);
      })
      .catch((err) => {
        if (err?.status === 404) setMissing(true);
        else handleError(err);
        setReady(true);
      });
  }, [id, handleError]);

  function change<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const starts = fromLocalInput(values.starts_at);
    const ends = fromLocalInput(values.ends_at);
    const local: Record<string, string> = {};
    if (!values.title_uz.trim()) local.title_uz = t.form.requiredError;
    if (!starts) local.starts_at = t.form.requiredError;
    if (!ends) local.ends_at = t.form.requiredError;
    if (starts && ends && values.ends_at <= values.starts_at) local.ends_at = p.datesError;
    if (Object.keys(local).length) {
      setErrors(local);
      toast("danger", t.errors.form);
      return;
    }
    setSaving(true);
    const body: Record<string, unknown> = {
      ...values,
      title_ru: values.title_ru || null,
      conditions_uz: values.conditions_uz || null,
      conditions_ru: values.conditions_ru || null,
      store: values.store ? Number(values.store) : null,
    };
    body.starts_at = starts;
    body.ends_at = ends;
    if (id && values.starts_at === initial.starts_at) delete body.starts_at;
    if (id && values.ends_at === initial.ends_at) delete body.ends_at;
    try {
      const saved = await api<Promotion>(id ? `promotions/${id}` : "promotions", { method: id ? "PATCH" : "POST", body });
      setErrors({});
      if (id) {
        setPromo(saved);
        setValues(fromPromotion(saved));
        setInitial(fromPromotion(saved));
        toast("success", p.saved);
      } else {
        toast("success", p.created);
        router.replace(`/${lang}/promotions/${saved.id}`);
      }
    } catch (err) {
      setErrors(handleError(err));
    }
    setSaving(false);
  }

  if (!ready) return <Loading label={t.table.loading} />;
  if (missing) {
    return (
      <>
        <p role="alert">{p.notFound}</p>
        <Link href={`/${lang}/promotions`}>← {p.title}</Link>
      </>
    );
  }
  const err = (key: string) => errors[key] || undefined;

  return (
    <>
      <Link className="back-link" href={`/${lang}/promotions`}>
        ← {p.title}
      </Link>
      <div className="page-head">
        <h1>{promo ? `${p.editTitle}: ${tr(promo, "title", lang)}` : p.newTitle}</h1>
        {promo && <Badge tone={toneOf(promo.status)}>{t.status[promo.status]}</Badge>}
        {promo?.is_demo && <DemoBadge />}
      </div>
      <form className="form" onSubmit={submit} noValidate>
        {errors._ && (
          <p className="form-error" role="alert">
            {errors._}
          </p>
        )}
        <fieldset className="panel form-section" disabled={!editable}>
          <div className="form-row">
            <TextField label={p.titleUz} lang="uz" required requiredLabel={t.form.required} value={values.title_uz} error={err("title_uz")} onChange={(e) => change("title_uz", e.target.value)} maxLength={150} />
            <TextField label={p.titleRu} lang="ru" value={values.title_ru} error={err("title_ru")} onChange={(e) => change("title_ru", e.target.value)} maxLength={150} />
          </div>
          <div className="form-row">
            <TextArea label={p.conditionsUz} lang="uz" rows={4} value={values.conditions_uz} error={err("conditions_uz")} onChange={(e) => change("conditions_uz", e.target.value)} />
            <TextArea label={p.conditionsRu} lang="ru" rows={4} value={values.conditions_ru} error={err("conditions_ru")} onChange={(e) => change("conditions_ru", e.target.value)} />
          </div>
          <div className="form-row">
            <TextField label={p.startsAt} type="datetime-local" required requiredLabel={t.form.required} value={values.starts_at} error={err("starts_at")} onChange={(e) => change("starts_at", e.target.value)} />
            <TextField label={p.endsAt} type="datetime-local" required requiredLabel={t.form.required} value={values.ends_at} error={err("ends_at")} onChange={(e) => change("ends_at", e.target.value)} />
          </div>
          <SelectField label={p.store} hint={p.storeHint} value={values.store} error={err("store")} onChange={(e) => change("store", e.target.value)}>
            <option value="">{p.wholeMall}</option>
            {stores.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </SelectField>
          <TextField label={p.bannerUrl} hint={p.bannerUrlHint} value={values.banner_url} error={err("banner_url")} onChange={(e) => change("banner_url", e.target.value)} maxLength={300} />
          <Checkbox label={p.isPublished} checked={values.is_published} onChange={(e) => change("is_published", e.target.checked)} />
        </fieldset>
        {editable && (
          <div className="form-actions">
            <Button type="submit" variant="primary" loading={saving} loadingLabel={t.actions.saving}>
              {id ? p.save : p.create}
            </Button>
            <Link className="btn btn--ghost" href={`/${lang}/promotions`}>
              {t.actions.cancel}
            </Link>
          </div>
        )}
      </form>
      <section className="panel form-section" aria-labelledby="banner-title">
        <h2 id="banner-title">{p.banner}</h2>
        {promo ? (
          <Banner promo={promo} onChange={setPromo} editable={can("promotions.change_promotion")} />
        ) : (
          <p className="muted">{p.bannerAfterCreate}</p>
        )}
      </section>
    </>
  );
}

function Banner({ promo, onChange, editable }: { promo: Promotion; onChange: (p: Promotion) => void; editable: boolean }) {
  const { lang, t, handleError } = useSession();
  const p = t.promotions;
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
      onChange(await api<Promotion>(`promotions/${promo.id}/banner`, { method: "POST", form }));
      toast("success", p.bannerUploaded);
    } catch (err) {
      setError(handleError(err).file ?? "");
    }
    if (input.current) input.current.value = "";
    setUploading(false);
  }

  return (
    <>
      {promo.banner_file_url && (
        // eslint-disable-next-line @next/next/no-img-element -- uploaded file, served by Django through /media
        <img className="banner-preview" src={promo.banner_file_url} alt={fill(p.bannerAlt, { name: tr(promo, "title", lang) })} />
      )}
      {editable && (
        <div className="field">
          <label className="field__label" htmlFor="banner-upload">
            {p.uploadBanner}
          </label>
          <input ref={input} id="banner-upload" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="banner-hint" disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
          <span className="field__hint" id="banner-hint">
            {p.bannerHint}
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
