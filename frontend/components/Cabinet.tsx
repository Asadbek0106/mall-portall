"use client";

// The tenant cabinet (TZ 5), only inside the Telegram Mini App. Telegram's signed launch data goes with every call
// and Django checks it each time, so there is no login or password here. Rules live in backend/bot/cabinet.py.
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import {
  changedOnly,
  cleanTelegram,
  cleanText,
  INIT_DATA_HEADER,
  parsePrice,
  showDay,
  type CabinetData,
  type CabinetProduct,
  type CabinetPromotion,
  type CabinetRequest,
} from "../lib/cabinet";
import { fill, type Dictionary } from "../lib/i18n";
import { insideTelegram, loadSdk } from "../lib/telegramSdk";

type T = Dictionary["cabinet"];
type Problem = "outside" | "expired" | "notLinked" | "failed";
type Errors = Record<string, string>;
type Reply = { ok: boolean; status: number; data: Record<string, unknown> };
type Call = (method: "GET" | "POST" | "PATCH", path: string, body?: object) => Promise<Reply>;
/** Sends a form; resolves to field errors ({} = saved). */
type Save = (method: "POST" | "PATCH", path: string, body: object) => Promise<Errors>;

const TABS = ["store", "products", "promotions", "requests"] as const;
type Tab = (typeof TABS)[number];

export default function Cabinet({ t }: { t: T }) {
  const initData = useRef("");
  const [data, setData] = useState<CabinetData | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [tab, setTab] = useState<Tab>("store");
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);

  // The answer appears above the form; on a phone it may be off the screen when the button is pressed.
  const messageRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) messageRef.current?.scrollIntoView({ block: "nearest" });
  }, [message]);

  const call = useCallback<Call>(async (method, path, body) => {
    try {
      const response = await fetch(`/api/cabinet${path}`, {
        method,
        headers: { [INIT_DATA_HEADER]: initData.current, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body && JSON.stringify(body),
        cache: "no-store",
      });
      if (response.status === 401) setProblem("expired");
      if (response.status === 403) setProblem("notLinked");
      return { ok: response.ok, status: response.status, data: await response.json().catch(() => ({})) };
    } catch {
      return { ok: false, status: 0, data: {} };
    }
  }, []);

  const load = useCallback(async () => {
    const reply = await call("GET", "");
    if (reply.ok) {
      setData(reply.data as unknown as CabinetData);
      setProblem(null);
    } else if (reply.status !== 401 && reply.status !== 403) setProblem("failed");
  }, [call]);

  const start = useCallback(async () => {
    setProblem(null);
    if (!insideTelegram()) return setProblem("outside");
    const app = await loadSdk();
    if (!app) return setProblem("failed");
    if (!app.initData) return setProblem("outside");
    initData.current = app.initData;
    await load();
  }, [load]);
  useEffect(() => {
    void start();
  }, [start]);

  const save: Save = async (method, path, body) => {
    setMessage(null);
    const reply = await call(method, path, body);
    if (reply.ok) {
      const texts = [
        reply.data.price_changed ? t.priceChanged : "",
        reply.data.sent ? t.sent : "",
      ].filter(Boolean);
      setMessage({ text: texts.join(" ") || t.nothingChanged });
      if (reply.data.price_changed) await load();
      return {};
    }
    if (reply.status === 400) {
      const known = t.errors as Record<string, string>;
      return Object.fromEntries(Object.keys(reply.data).map((field) => [field, known[field] ?? t.errors.other]));
    }
    const text = reply.status === 429 ? t.tooFast : reply.status === 409 ? t.tooManyPending : reply.status === 404 ? t.gone : t.failed;
    setMessage({ text, bad: true });
    return { "": text };
  };

  if (problem) {
    return (
      <Shell t={t}>
        <div className="notice" role="alert">
          <p>{t.problems[problem]}</p>
          {problem === "failed" && (
            <button type="button" className="button" onClick={() => void start()}>
              {t.retry}
            </button>
          )}
        </div>
      </Shell>
    );
  }
  if (!data) {
    return (
      <Shell t={t}>
        <p className="muted" role="status">
          {t.loading}
        </p>
      </Shell>
    );
  }
  return (
    <Shell t={t} store={data.store.name}>
      <nav className="cab-tabs" aria-label={t.title}>
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => {
              setTab(name);
              setMessage(null);
            }}
          >
            {t.tabs[name]}
          </button>
        ))}
      </nav>
      <p ref={messageRef} className="cab-message" role="status" data-bad={message?.bad || undefined}>
        {message?.text}
      </p>
      {tab === "store" && <StoreForm store={data.store} t={t} save={save} />}
      {tab === "products" && <Products items={data.products} t={t} save={save} />}
      {tab === "promotions" && <Promotions items={data.promotions} t={t} save={save} />}
      {tab === "requests" && <Requests t={t} call={call} />}
    </Shell>
  );
}

function Shell({ t, store, children }: { t: T; store?: string; children: ReactNode }) {
  return (
    <div className="cabinet">
      <h1 className="page-title">{store ?? t.title}</h1>
      {store && <p className="lead">{t.intro}</p>}
      {children}
    </div>
  );
}

/** Label, control and its error, tied together for screen readers. */
function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="field">
      {label}
      {children}
      {hint && <small>{hint}</small>}
      {error && (
        <span className="cab-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

/** Shared by every form: blocks a second press while sending and keeps the field errors. */
function useForm(submit: (values: FormData) => Errors | Promise<Errors>, done?: () => void) {
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const found = await submit(new FormData(event.currentTarget));
    setBusy(false);
    setErrors(found);
    if (Object.keys(found).length === 0) done?.();
  }
  return { errors, busy, onSubmit };
}

const text = (values: FormData, name: string) => cleanText(String(values.get(name) ?? ""));

function Buttons({ t, label, busy, cancel }: { t: T; label: string; busy: boolean; cancel?: () => void }) {
  return (
    <div className="cab-buttons">
      <button type="submit" className="button" disabled={busy}>
        {busy ? t.sending : label}
      </button>
      {cancel && (
        <button type="button" className="link-button" onClick={cancel}>
          {t.cancel}
        </button>
      )}
    </div>
  );
}

function StoreForm({ store, t, save }: { store: CabinetData["store"]; t: T; save: Save }) {
  const { errors, busy, onSubmit } = useForm((v) =>
    save(
      "PATCH",
      "/store",
      changedOnly(
        {
          phone: text(v, "phone"),
          telegram: cleanTelegram(text(v, "telegram")),
          working_hours_uz: text(v, "working_hours_uz"),
          working_hours_ru: text(v, "working_hours_ru"),
        },
        store,
      ),
    ),
  );
  return (
    <form className="cab-form" onSubmit={onSubmit} noValidate>
      <Field label={t.store.phone} error={errors.phone}>
        <input name="phone" type="tel" maxLength={25} defaultValue={store.phone} aria-invalid={!!errors.phone} />
      </Field>
      <Field label={t.store.telegram} hint={t.store.telegramHint} error={errors.telegram}>
        <input name="telegram" autoCapitalize="none" maxLength={60} defaultValue={store.telegram} aria-invalid={!!errors.telegram} />
      </Field>
      <Field label={t.store.hoursUz} error={errors.working_hours_uz}>
        <input name="working_hours_uz" maxLength={100} defaultValue={store.working_hours_uz ?? ""} />
      </Field>
      <Field label={t.store.hoursRu} error={errors.working_hours_ru}>
        <input name="working_hours_ru" maxLength={100} defaultValue={store.working_hours_ru ?? ""} />
      </Field>
      <Buttons t={t} label={t.send} busy={busy} />
    </form>
  );
}

function Products({ items, t, save }: { items: CabinetProduct[]; t: T; save: Save }) {
  const [open, setOpen] = useState<number | "new" | null>(null);
  const [query, setQuery] = useState("");
  const close = () => setOpen(null);
  const q = query.trim().toLowerCase();
  const shown = q ? items.filter((p) => p.name.toLowerCase().includes(q)) : items;
  const price = (p: CabinetProduct) =>
    p.price === null ? t.products.noPrice : fill(t.products.sum, { price: p.price.toLocaleString("ru-RU") });
  return (
    <>
      {open === "new" ? (
        <ProductForm t={t} save={save} close={close} />
      ) : (
        <button type="button" className="button" onClick={() => setOpen("new")}>
          {t.products.add}
        </button>
      )}
      {items.length > 8 && (
        <Field label={t.products.search}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </Field>
      )}
      {shown.length === 0 && <p className="muted">{items.length ? t.products.notFound : t.products.empty}</p>}
      <ul className="cab-list">
        {shown.map((p) => (
          <li key={p.id} className="cab-card">
            <div className="cab-row">
              <div>
                <h2>{p.name}</h2>
                <p>
                  {price(p)} · {p.in_stock ? t.products.inStock : t.products.outOfStock}
                  {!p.is_published && ` · ${t.hidden}`}
                </p>
              </div>
              {open !== p.id && (
                <button type="button" className="link-button" aria-label={`${t.edit}: ${p.name}`} onClick={() => setOpen(p.id)}>
                  {t.edit}
                </button>
              )}
            </div>
            {open === p.id && <ProductForm product={p} t={t} save={save} close={close} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function ProductForm({ product, t, save, close }: { product?: CabinetProduct; t: T; save: Save; close: () => void }) {
  const { errors, busy, onSubmit } = useForm((v) => {
    const price = parsePrice(text(v, "price"));
    const wrong: Errors = {};
    if (!product && !text(v, "name")) wrong.name = t.errors.name;
    if (price === undefined) wrong.price = t.errors.price;
    if (price === undefined || Object.keys(wrong).length) return wrong;
    const body = { price, in_stock: v.get("in_stock") === "on" };
    return product ? save("PATCH", `/products/${product.id}`, changedOnly(body, product)) : save("POST", "/products", { name: text(v, "name"), ...body });
  }, close);
  return (
    <form className="cab-form" onSubmit={onSubmit} noValidate>
      {!product && (
        <Field label={t.products.name} error={errors.name}>
          <input name="name" maxLength={120} aria-invalid={!!errors.name} />
        </Field>
      )}
      <Field label={t.products.price} hint={product ? t.products.priceHintEdit : t.products.priceHint} error={errors.price}>
        <input name="price" inputMode="numeric" maxLength={14} defaultValue={product?.price ?? ""} aria-invalid={!!errors.price} />
      </Field>
      <label className="cab-check">
        <input type="checkbox" name="in_stock" defaultChecked={product?.in_stock ?? true} />
        {t.products.inStock}
      </label>
      <Buttons t={t} label={product ? t.save : t.send} busy={busy} cancel={close} />
    </form>
  );
}

function Promotions({ items, t, save }: { items: CabinetPromotion[]; t: T; save: Save }) {
  const [open, setOpen] = useState<number | "new" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      {open === "new" ? (
        <PromotionForm t={t} save={save} close={close} />
      ) : (
        <button type="button" className="button" onClick={() => setOpen("new")}>
          {t.promotions.add}
        </button>
      )}
      {items.length === 0 && <p className="muted">{t.promotions.empty}</p>}
      <ul className="cab-list">
        {items.map((p) => (
          <li key={p.id} className="cab-card">
            <div className="cab-row">
              <div>
                <h2>{p.title_uz || p.title_ru}</h2>
                <p>
                  {showDay(p.start)} – {showDay(p.end)}
                  {!p.is_published && ` · ${t.hidden}`}
                </p>
              </div>
              {open !== p.id && (
                <button
                  type="button"
                  className="link-button"
                  aria-label={`${t.edit}: ${p.title_uz || p.title_ru}`}
                  onClick={() => setOpen(p.id)}
                >
                  {t.edit}
                </button>
              )}
            </div>
            {open === p.id && <PromotionForm promotion={p} t={t} save={save} close={close} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function PromotionForm({ promotion: p, t, save, close }: { promotion?: CabinetPromotion; t: T; save: Save; close: () => void }) {
  const { errors, busy, onSubmit } = useForm((v) => {
    const body = {
      title_uz: text(v, "title_uz"),
      conditions_uz: text(v, "conditions_uz"),
      title_ru: text(v, "title_ru"),
      conditions_ru: text(v, "conditions_ru"),
      start: text(v, "start"),
      end: text(v, "end"),
    };
    const wrong: Errors = {};
    if (!body.title_uz) wrong.title_uz = t.errors.title_uz;
    if (!body.start) wrong.start = t.errors.start;
    if (!body.end || body.end < body.start) wrong.end = t.errors.end;
    if (Object.keys(wrong).length) return wrong;
    return p ? save("PATCH", `/promotions/${p.id}`, changedOnly(body, p)) : save("POST", "/promotions", body);
  }, close);
  return (
    <form className="cab-form" onSubmit={onSubmit} noValidate>
      <Field label={t.promotions.titleUz} error={errors.title_uz}>
        <input name="title_uz" maxLength={150} defaultValue={p?.title_uz ?? ""} aria-invalid={!!errors.title_uz} />
      </Field>
      <Field label={t.promotions.conditionsUz} error={errors.conditions_uz}>
        <textarea name="conditions_uz" rows={3} maxLength={1000} defaultValue={p?.conditions_uz ?? ""} />
      </Field>
      <Field label={t.promotions.titleRu} hint={t.promotions.ruHint} error={errors.title_ru}>
        <input name="title_ru" maxLength={150} defaultValue={p?.title_ru ?? ""} />
      </Field>
      <Field label={t.promotions.conditionsRu} error={errors.conditions_ru}>
        <textarea name="conditions_ru" rows={3} maxLength={1000} defaultValue={p?.conditions_ru ?? ""} />
      </Field>
      <div className="cab-days">
        <Field label={t.promotions.start} error={errors.start}>
          <input type="date" name="start" defaultValue={p?.start} aria-invalid={!!errors.start} />
        </Field>
        <Field label={t.promotions.end} error={errors.end}>
          <input type="date" name="end" defaultValue={p?.end} aria-invalid={!!errors.end} />
        </Field>
      </div>
      <Buttons t={t} label={t.send} busy={busy} cancel={close} />
    </form>
  );
}

function Requests({ t, call }: { t: T; call: Call }) {
  const [rows, setRows] = useState<CabinetRequest[] | null>(null);
  const [next, setNext] = useState<number | null>(1);
  const [state, setState] = useState<"loading" | "failed" | "ready">("loading");
  const load = useCallback(
    async (page: number) => {
      setState("loading");
      const reply = await call("GET", `/requests?page=${page}`);
      if (!reply.ok) return setState("failed");
      const { results, has_more } = reply.data as { results: CabinetRequest[]; has_more: boolean };
      // A request sent meanwhile shifts the pages: keep each row once.
      setRows((old) => (page === 1 ? results : [...(old ?? []), ...results.filter((r) => !old?.some((o) => o.id === r.id))]));
      setNext(has_more ? page + 1 : null);
      setState("ready");
    },
    [call],
  );
  useEffect(() => {
    void load(1);
  }, [load]);
  return (
    <>
      {rows?.length === 0 && <p className="muted">{t.requests.empty}</p>}
      <ul className="cab-list">
        {rows?.map((r) => (
          <li key={r.id} className="cab-card">
            <h2>
              {t.requests.kinds[r.kind]}
              {r.what && `: ${r.what}`}
            </h2>
            <p>
              <span className="cab-status" data-status={r.status}>
                {t.requests.statuses[r.status]}
              </span>{" "}
              <time dateTime={r.created_at}>{localTime(r.created_at)}</time>
            </p>
            {r.review_note && (
              <p>
                {t.requests.reason}: {r.review_note}
              </p>
            )}
          </li>
        ))}
      </ul>
      {state === "loading" && (
        <p className="muted" role="status">
          {t.loading}
        </p>
      )}
      {state === "failed" && <p role="alert">{t.problems.failed}</p>}
      {state !== "loading" && next && (
        <button type="button" className="link-button" onClick={() => void load(next)}>
          {state === "failed" ? t.retry : t.requests.more}
        </button>
      )}
    </>
  );
}

/** 22.12.2026, 15:40 in Tashkent, whatever the phone's own time zone is. */
function localTime(iso: string): string {
  return new Date(iso).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent", dateStyle: "short", timeStyle: "short" });
}
