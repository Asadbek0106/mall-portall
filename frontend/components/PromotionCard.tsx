import Link from "next/link";

import type { Promotion } from "../lib/api";
import type { Dictionary } from "../lib/i18n";
import { fill } from "../lib/i18n";
import { tr, type Locale } from "../lib/locale";

export function formatDate(iso: string, lang: Locale) {
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", { day: "numeric", month: "long" }).format(new Date(iso));
}

export default function PromotionCard({ p, lang, t }: { p: Promotion; lang: Locale; t: Dictionary["promotions"] }) {
  const conditions = tr(p.conditions, lang);
  return (
    <article className="promo-card">
      {p.banner_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.banner_url} alt="" className="promo-banner" loading="lazy" />
      )}
      <h3>{tr(p.title, lang)}</h3>
      {conditions && <p>{conditions}</p>}
      <p className="promo-meta">
        <span>{fill(t.period, { start: formatDate(p.starts_at, lang), end: formatDate(p.ends_at, lang) })}</span>
        <span>
          {p.store ? <Link href={`/${lang}/stores/${p.store.slug}`}>{p.store.name}</Link> : t.mallWide}
        </span>
      </p>
    </article>
  );
}
