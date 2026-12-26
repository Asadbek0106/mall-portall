"use client";

import type { ReactNode } from "react";

import type { Promotion } from "../lib/api";
import type { Dictionary } from "../lib/i18n";
import type { Locale } from "../lib/locale";
import { activePromotions } from "../lib/promotions";
import { useNow } from "../lib/useNow";
import PromotionCard from "./PromotionCard";

/**
 * Promotion cards that stay true on a cached page: once a promotion ends, its card goes away in the browser;
 * when none is left, `empty` shows (nothing by default, so the home section disappears with its heading).
 * `head` turns the list into a home-page section with that heading.
 */
export default function ActivePromotions({
  promotions,
  periods,
  lang,
  t,
  heading,
  limit,
  head,
  empty = null,
}: {
  promotions: Promotion[];
  periods: Record<number, string>; // promoPeriods(), made on the server
  lang: Locale;
  t: Dictionary["promotions"];
  heading?: "h2" | "h3";
  limit?: number;
  head?: ReactNode;
  empty?: ReactNode;
}) {
  const now = useNow();
  const shown = activePromotions(promotions, now).slice(0, limit);
  if (shown.length === 0) return empty;
  const grid = (
    <div className="promo-grid">
      {shown.map((p) => (
        <PromotionCard key={p.id} p={p} lang={lang} t={t} heading={heading} period={periods[p.id] ?? ""} now={now} />
      ))}
    </div>
  );
  if (head === undefined) return grid;
  return (
    <section className="section">
      {head}
      {grid}
    </section>
  );
}
