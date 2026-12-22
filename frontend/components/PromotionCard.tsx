import Link from "next/link";

import type { Promotion } from "../lib/api";
import { formatDay, formatLastDay } from "../lib/dates";
import type { Dictionary } from "../lib/i18n";
import { fill } from "../lib/i18n";
import { tr, type Locale } from "../lib/locale";
import SafeImage from "./SafeImage";

/** `heading` keeps the outline in order: h2 under the page's h1, h3 under a section's h2. */
export default function PromotionCard({
  p,
  lang,
  t,
  heading: Heading = "h3",
}: {
  p: Promotion;
  lang: Locale;
  t: Dictionary["promotions"];
  heading?: "h2" | "h3";
}) {
  const conditions = tr(p.conditions, lang);
  return (
    <article className="promo-card">
      {p.banner_url && <SafeImage src={p.banner_url} alt="" className="promo-banner" />}
      <Heading>{tr(p.title, lang)}</Heading>
      {conditions && <p>{conditions}</p>}
      <p className="promo-meta">
        <span>{fill(t.period, { start: formatDay(p.starts_at, lang), end: formatLastDay(p.ends_at, lang) })}</span>
        <span>
          {p.store ? <Link href={`/${lang}/stores/${p.store.slug}`}>{p.store.name}</Link> : t.mallWide}
        </span>
      </p>
    </article>
  );
}
