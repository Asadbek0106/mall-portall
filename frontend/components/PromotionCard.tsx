import Link from "next/link";

import type { Promotion } from "../lib/api";
import type { Dictionary } from "../lib/i18n";
import { tr, type Locale } from "../lib/locale";
import { daysLeftText, promoDaysLeft } from "../lib/promotions";
import SafeImage from "./SafeImage";

/**
 * `heading` keeps the outline in order: h2 under the page's h1, h3 under a section's h2.
 * `now` comes from the browser (useNow); null on the server, so a cached page never shows an old "3 kun qoldi".
 * `period` is made on the server (promoPeriods): the card is also drawn in the browser, which lacks Uzbek month names.
 */
export default function PromotionCard({
  p,
  lang,
  t,
  heading: Heading = "h3",
  period,
  now = null,
}: {
  p: Promotion;
  lang: Locale;
  t: Dictionary["promotions"];
  heading?: "h2" | "h3";
  period: string;
  now?: Date | null;
}) {
  const conditions = tr(p.conditions, lang);
  const days = now ? promoDaysLeft(p.ends_at, now) : null;
  const daysLeft = days === null ? null : daysLeftText(days, lang, t);
  return (
    <article className="promo-card">
      {p.banner_url && <SafeImage src={p.banner_url} alt="" className="promo-banner" />}
      {daysLeft && <p className={days === 0 ? "promo-days promo-days-today" : "promo-days"}>{daysLeft}</p>}
      <Heading>{tr(p.title, lang)}</Heading>
      {conditions && <p>{conditions}</p>}
      <p className="promo-meta">
        <span>{period}</span>
        <span>
          {p.store ? <Link href={`/${lang}/stores/${p.store.slug}`}>{p.store.name}</Link> : t.mallWide}
        </span>
      </p>
    </article>
  );
}
