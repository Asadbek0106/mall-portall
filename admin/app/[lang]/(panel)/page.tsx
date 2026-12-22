"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";

import { StatTile } from "../../../components/Charts";
import { usePageTitle, useSession } from "../../../components/Session";
import { api } from "../../../lib/api";
import { formatDate } from "../../../lib/format";
import { fill } from "../../../lib/i18n";
import { COUNT_EVENT } from "../../../lib/notifications";
import { compact } from "../../../lib/series";
import { useUrlFilters } from "../../../lib/useUrlFilters";

type Period = "day" | "week" | "month";
type CardKey = "page_views" | "searches" | "store_views" | "phone_clicks" | "telegram_clicks" | "active_promotions" | "pending_moderation";
type Dashboard = { period: Period; since: string; cards: Partial<Record<CardKey, number>> };

const PERIODS: Period[] = ["day", "week", "month"];
const EVENT_CARDS: CardKey[] = ["page_views", "searches", "store_views", "phone_clicks", "telegram_clicks"];

function DashboardView() {
  const { me, lang, t, can, handleError } = useSession();
  const d = t.dashboard;
  usePageTitle(d.title);
  const { values, set } = useUrlFilters(["period"] as const);
  const period: Period = PERIODS.includes(values.period as Period) ? (values.period as Period) : "week";
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<Dashboard>(`dashboard?period=${period}`)
      .then(setData)
      .catch(handleError)
      .finally(() => setLoading(false));
  }, [period, handleError]);

  // Keeps the "waiting" card equal to the number in the top bar, without another request.
  useEffect(() => {
    const onCount = (e: Event) => {
      const pending = (e as CustomEvent<number>).detail;
      setData((d) => (d && "pending_moderation" in d.cards ? { ...d, cards: { ...d.cards, pending_moderation: pending } } : d));
    };
    window.addEventListener(COUNT_EVENT, onCount);
    return () => window.removeEventListener(COUNT_EVENT, onCount);
  }, []);

  const cards = data?.cards ?? {};
  const hasEvents = EVENT_CARDS.some((key) => key in cards);
  const now = (["pending_moderation", "active_promotions"] as CardKey[]).filter((key) => key in cards);

  return (
    <>
      <div className="page-head">
        <h1>{fill(d.hello, { name: me.first_name || me.username })}</h1>
      </div>

      {now.length > 0 && (
        <section className="stats" aria-label={d.nowNote}>
          {"pending_moderation" in cards && (
            <StatTile
              label={d.cards.pending_moderation}
              value={compact(cards.pending_moderation ?? 0, lang)}
              note={d.nowNote}
              href={`/${lang}/moderation`}
              hrefLabel={d.openModeration}
            />
          )}
          {"active_promotions" in cards && (
            <StatTile
              label={d.cards.active_promotions}
              value={compact(cards.active_promotions ?? 0, lang)}
              note={d.nowNote}
              href={`/${lang}/promotions?status=active`}
              hrefLabel={d.openPromotions}
            />
          )}
        </section>
      )}

      {hasEvents && (
        <>
          {/* One filter row above the numbers it scopes. */}
          <div className="filters filters--inline" role="group" aria-label={d.period}>
            <div className="segmented">
              {PERIODS.map((p) => (
                <button key={p} type="button" aria-pressed={p === period} onClick={() => set({ period: p === "week" ? "" : p })}>
                  {d.periods[p]}
                </button>
              ))}
            </div>
            {data && <span className="muted">{fill(d.since, { date: formatDate(data.since, lang) })}</span>}
          </div>
          <section className="stats" aria-label={d.periods[period]} style={{ opacity: loading ? 0.6 : 1 }} aria-busy={loading}>
            {EVENT_CARDS.filter((key) => key in cards).map((key) => (
              <StatTile key={key} label={d.cards[key]} value={compact(cards[key] ?? 0, lang)} />
            ))}
          </section>
          {can("analytics.view_report") && (
            <p>
              <Link href={`/${lang}/analytics`}>{d.openAnalytics} →</Link>
            </p>
          )}
        </>
      )}

      {data && !hasEvents && now.length === 0 && <p className="muted">{d.empty}</p>}
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardView />
    </Suspense>
  );
}
