"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { api, apiAll } from "../lib/api";
import { slugify } from "../lib/format";
import { fill } from "../lib/i18n";
import { tr, type Category, type Floor, type Photo, type Store, type Zone } from "../lib/types";
import { imageTooBig } from "../lib/uploads";
import DemoBadge from "./DemoBadge";
import { usePageTitle, useSession } from "./Session";
import Button from "./ui/Button";
import { Checkbox, SelectField, TextArea, TextField } from "./ui/Field";
import { Loading } from "./ui/Loading";
import Modal from "./ui/Modal";
import { useToast } from "./ui/Toast";

type Values = {
  name: string;
  slug: string;
  categories: number[];
  zone: string;
  phone: string;
  telegram: string;
  working_hours_uz: string;
  working_hours_ru: string;
  description_uz: string;
  description_ru: string;
  product_types_uz: string;
  product_types_ru: string;
  photo_url: string;
  is_published: boolean;
};

const EMPTY: Values = {
  name: "", slug: "", categories: [], zone: "", phone: "", telegram: "", working_hours_uz: "", working_hours_ru: "",
  description_uz: "", description_ru: "", product_types_uz: "", product_types_ru: "", photo_url: "", is_published: false,
};

function fromStore(store: Store): Values {
  return {
    name: store.name,
    slug: store.slug,
    categories: store.categories,
    zone: store.zone ? String(store.zone) : "",
    phone: store.phone,
    telegram: store.telegram,
    working_hours_uz: store.working_hours_uz ?? "",
    working_hours_ru: store.working_hours_ru ?? "",
    description_uz: store.description_uz ?? "",
    description_ru: store.description_ru ?? "",
    product_types_uz: store.product_types_uz ?? "",
    product_types_ru: store.product_types_ru ?? "",
    photo_url: store.photo_url,
    is_published: store.is_published,
  };
}

/** Create (id = null) or edit a store. Photos can be added once the store exists. */
export default function StoreForm({ id }: { id: number | null }) {
  const { lang, t, can, handleError } = useSession();
  const s = t.stores;
  const toast = useToast();
  const router = useRouter();
  usePageTitle(id ? s.editTitle : s.newTitle);
  const [store, setStore] = useState<Store | null>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const editable = can(id ? "catalog.change_store" : "catalog.add_store");

  useEffect(() => {
    Promise.all([
      api<Category[]>("categories"),
      api<Floor[]>("floors"),
      apiAll<Zone>("zones"),
      id ? api<Store>(`stores/${id}`) : Promise.resolve(null),
    ])
      .then(([c, f, z, st]) => {
        setCategories(c);
        setFloors(f);
        setZones(z);
        if (st) {
          setStore(st);
          setValues(fromStore(st));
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
    setValues((v) => ({ ...v, [key]: value, ...(key === "name" && !slugTouched ? { slug: slugify(String(value)) } : {}) }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (values.categories.length === 0) {
      setErrors({ categories: s.categoriesError });
      toast("danger", t.errors.form);
      return;
    }
    setSaving(true);
    const body = { ...values, zone: values.zone ? Number(values.zone) : null };
    try {
      const saved = await api<Store>(id ? `stores/${id}` : "stores", { method: id ? "PATCH" : "POST", body });
      setErrors({});
      if (id) {
        setStore(saved);
        setValues(fromStore(saved));
        toast("success", s.saved);
      } else {
        toast("success", s.created);
        router.replace(`/${lang}/stores/${saved.id}`);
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
        <p role="alert">{s.notFound}</p>
        <Link href={`/${lang}/stores`}>← {s.title}</Link>
      </>
    );
  }

  const floorLabel = (floorId: number) => {
    const floor = floors.find((f) => f.id === floorId);
    return floor ? fill(s.floorLabel, { building: floor.building_code ?? "—", number: floor.number }) : "";
  };
  const err = (key: string) => errors[key] || undefined;

  return (
    <>
      <Link className="back-link" href={`/${lang}/stores`}>
        ← {s.title}
      </Link>
      <div className="page-head">
        <h1>{id ? `${s.editTitle}: ${store?.name}` : s.newTitle}</h1>
        {store?.is_demo && <DemoBadge />}
      </div>
      <form className="form" onSubmit={submit} noValidate>
        {errors._ && (
          <p className="form-error" role="alert">
            {errors._}
          </p>
        )}
        <fieldset className="panel form-section" disabled={!editable}>
          <h2>{s.sectionMain}</h2>
          <div className="form-row">
            <TextField label={s.name} hint={s.nameHint} required requiredLabel={t.form.required} value={values.name} error={err("name")} onChange={(e) => change("name", e.target.value)} maxLength={100} />
            <TextField
              label={s.slug}
              hint={fill(s.slugHint, { slug: values.slug || "…" })}
              required
              requiredLabel={t.form.required}
              value={values.slug}
              error={err("slug")}
              onChange={(e) => {
                setSlugTouched(true);
                change("slug", e.target.value);
              }}
              pattern="[a-z0-9-]+"
              maxLength={50}
            />
          </div>
          <fieldset className="choice-group" aria-describedby={errors.categories ? "categories-error" : undefined}>
            <legend className="field__label">
              {s.categories}
              <span className="field__required" aria-hidden="true">*</span>
            </legend>
            <div className="choice-group__options">
              {categories.map((c) => (
                <Checkbox
                  key={c.id}
                  label={tr(c, "name", lang)}
                  checked={values.categories.includes(c.id)}
                  onChange={(e) =>
                    change("categories", e.target.checked ? [...values.categories, c.id] : values.categories.filter((x) => x !== c.id))
                  }
                />
              ))}
            </div>
            {errors.categories && (
              <span className="field__error" id="categories-error" role="alert">
                {errors.categories}
              </span>
            )}
          </fieldset>
          <Checkbox label={s.isPublished} checked={values.is_published} onChange={(e) => change("is_published", e.target.checked)} />
        </fieldset>

        <fieldset className="panel form-section" disabled={!editable}>
          <h2>{s.sectionPlace}</h2>
          <SelectField label={s.zone} hint={s.zoneHint} value={values.zone} error={err("zone")} onChange={(e) => change("zone", e.target.value)}>
            <option value="">{s.zoneNone}</option>
            {floors.map((floor) => (
              <optgroup key={floor.id} label={floorLabel(floor.id)}>
                {zones
                  .filter((z) => z.floor === floor.id)
                  .map((z) => {
                    const taken = z.store && z.store.id !== id ? z.store.name : null;
                    return (
                      <option key={z.id} value={z.id} disabled={Boolean(taken)}>
                        {taken ? `${z.code} — ${fill(s.zoneTaken, { name: taken })}` : z.code}
                      </option>
                    );
                  })}
              </optgroup>
            ))}
          </SelectField>
          <div className="form-row">
            <TextField label={s.phone} hint={s.phoneHint} type="tel" value={values.phone} error={err("phone")} onChange={(e) => change("phone", e.target.value)} maxLength={25} />
            <TextField label={s.telegram} hint={s.telegramHint} value={values.telegram} error={err("telegram")} onChange={(e) => change("telegram", e.target.value.replace(/^@/, ""))} maxLength={32} />
          </div>
        </fieldset>

        <fieldset className="panel form-section" disabled={!editable}>
          <h2>{s.sectionTexts}</h2>
          <div className="form-row">
            <TextField label={`${s.hours} (uz)`} lang="uz" value={values.working_hours_uz} error={err("working_hours_uz")} onChange={(e) => change("working_hours_uz", e.target.value)} maxLength={100} />
            <TextField label={`${s.hours} (ru)`} lang="ru" value={values.working_hours_ru} error={err("working_hours_ru")} onChange={(e) => change("working_hours_ru", e.target.value)} maxLength={100} />
          </div>
          <div className="form-row">
            <TextArea label={`${s.description} (uz)`} lang="uz" rows={4} value={values.description_uz} onChange={(e) => change("description_uz", e.target.value)} />
            <TextArea label={`${s.description} (ru)`} lang="ru" rows={4} value={values.description_ru} onChange={(e) => change("description_ru", e.target.value)} />
          </div>
          <div className="form-row">
            <TextField label={`${s.productTypes} (uz)`} lang="uz" value={values.product_types_uz} onChange={(e) => change("product_types_uz", e.target.value)} maxLength={200} />
            <TextField label={`${s.productTypes} (ru)`} lang="ru" value={values.product_types_ru} onChange={(e) => change("product_types_ru", e.target.value)} maxLength={200} />
          </div>
          <TextField label={s.photoUrl} hint={s.photoUrlHint} value={values.photo_url} error={err("photo_url")} onChange={(e) => change("photo_url", e.target.value)} maxLength={300} />
        </fieldset>

        {editable && (
          <div className="form-actions">
            <Button type="submit" variant="primary" loading={saving} loadingLabel={t.actions.saving}>
              {id ? s.save : s.create}
            </Button>
            <Link className="btn btn--ghost" href={`/${lang}/stores`}>
              {t.actions.cancel}
            </Link>
          </div>
        )}
      </form>

      <section className="panel form-section" aria-labelledby="photos-title">
        <h2 id="photos-title">{s.sectionPhotos}</h2>
        {store ? <Photos store={store} onChange={(photos) => setStore({ ...store, photos })} editable={can("catalog.change_store")} /> : <p className="muted">{s.photosAfterCreate}</p>}
      </section>
    </>
  );
}

function Photos({ store, onChange, editable }: { store: Store; onChange: (photos: Photo[]) => void; editable: boolean }) {
  const { t, handleError } = useSession();
  const s = t.stores;
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [toDelete, setToDelete] = useState<Photo | null>(null);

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
      const photo = await api<Photo>(`stores/${store.id}/photos`, { method: "POST", form });
      onChange([...store.photos, photo]);
      toast("success", s.uploaded);
    } catch (err) {
      setError(handleError(err).file ?? "");
    }
    if (input.current) input.current.value = "";
    setUploading(false);
  }

  async function remove() {
    if (!toDelete) return;
    try {
      await api(`stores/${store.id}/photos/${toDelete.id}`, { method: "DELETE" });
      onChange(store.photos.filter((p) => p.id !== toDelete.id));
      toast("success", s.photoDeleted);
    } catch (err) {
      handleError(err);
    }
    setToDelete(null);
  }

  return (
    <>
      {store.photos.length === 0 ? (
        <p className="muted">{s.photosEmpty}</p>
      ) : (
        <ul className="photo-grid">
          {store.photos.map((photo, i) => (
            <li key={photo.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded files, served by Django through /media */}
              <img src={photo.url} alt={fill(s.photoAlt, { name: store.name, n: i + 1 })} loading="lazy" />
              {editable && (
                <Button size="sm" variant="ghost" onClick={() => setToDelete(photo)}>
                  {s.photoDelete}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {editable && (
        <div className="field">
          <label className="field__label" htmlFor="photo-upload">
            {s.upload}
          </label>
          <input
            ref={input}
            id="photo-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-describedby="photo-hint"
            disabled={uploading}
            onChange={(e) => upload(e.target.files?.[0])}
          />
          <span className="field__hint" id="photo-hint">
            {s.photosHint}
          </span>
          {error && (
            <span className="field__error" role="alert">
              {error}
            </span>
          )}
        </div>
      )}
      <Modal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={s.photoDeleteTitle}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)} autoFocus>
              {s.keep}
            </Button>
            <Button variant="danger" onClick={remove}>
              {s.photoDelete}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{s.photoDeleteText}</p>
      </Modal>
    </>
  );
}
