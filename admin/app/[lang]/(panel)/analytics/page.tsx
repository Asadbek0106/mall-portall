"use client";

import { Suspense, useEffect, useMemo, useState } from "react";

import { BarList, ColumnChart, Meter, StatTile, type Point } from "../../../../components/Charts";
import { usePageTitle, useSession } from "../../../../components/Session";
import EmptyState from "../../../../components/ui/EmptyState";
import { SelectField } from "../../../../components/ui/Field";
import { api, query } from "../../../../lib/api";
import { formatDate } from "../../../../lib/format";
import { fill } from "../../../../lib/i18n";
import { compact, fillBuckets, type Period } from "../../../../lib/series";
import { useUrlFilters } from "../../../../lib/useUrlFilters";

type Counts = { pages: number; searches: number; found: number; views: number; contacts: number; promos: number; found_pct: number | null; view_per_search: number | null; contact_per_view: number | null };
type Report = {
  period: Period;
  since: string;
  channel: string;
  rows: (Counts & { bucket: string })[];
  total: Counts;
  top_queries: { query: string; n: number }[];
  not_found: { query: string; n: number }[];
  top_stores: { store__name: string; views: number; contacts: number; contact_per_view: number | null }[];
  content_pct: number;
  content_gaps: { store: string; missing: string }[];
};

const PERIODS: Period[] = ["day", "week", "month"];
const CHANNELS = ["site", "miniapp", "bot"] as const;
const TREND: ("pages" | "searches" | "views" | "contacts")[] = ["pages", "searches", "views", "contacts"];

function pointLabel(day: string, period: Period, lang: string, weekOf: string) {
  const date = new Date(`${day}T00:00:00Z`);
  const locale = lang === "ru" ? "ru-RU" : "uz-UZ";
  if (period === "month") {
    const short = new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit", timeZone: "UTC" }).format(date);
    const long = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
    return { label: short, long };
  }
  const dm = new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(date);
  const full = new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(date);
  return { label: dm, long: period === "week" ? fill(weekOf, { date: full }) : full };
}

function AnalyticsView() {
  const { lang, t, handleError } = useSession();
  const a = t.analytics;
  usePageTitle(a.title);
  const { values, set } = useUrlFilters(["period", "channel"] as const);
  const period: Period = PERIODS.includes(values.period as Period) ? (values.period as Period) : "week";
  const channel = (CHANNELS as readonly string[]).includes(values.channel) ? values.channel : "";
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<Report>(`analytics${query({ period, channel })}`)
      .then(setReport)
      .catch(handleError)
      .finally(() => setLoading(false));
  }, [period, channel, handleError]);

  const series = useMemo(() => {
    if (!report) return null;
    return TREND.map((metric) => ({
      metric,
      points: fillBuckets(report.rows, report.since, report.period, (row) => row[metric]).map((p): Point => ({
        ...pointLabel(p.day, report.period, lang, a.weekOf),
        value: p.value,
      })),
    }));
  }, [report, lang, a.weekOf]);

  const pct = (v: number | null) => (v === null ? a.dash : `${v}%`);
  const missingText = (text: string) =>
    text
      .split(", ")
      .map((key) => (a.missing as Record<string, string>)[key] ?? key)
      .join(", ");
  const total = report?.total;
  const empty = total && total.pages + total.searches + total.views + total.contacts + total.promos === 0;

  return (
    <>
      <div className="page-head">
        <h1>{a.title}</h1>
        {/* A plain link: the browser downloads the file with the session cookie (same origin). */}
        <a className="btn btn--secondary" href={`/api/admin/analytics.csv${query({ period, channel })}`} download>
          {a.export}
        </a>
      </div>

      <div className="filters" role="group" aria-label={a.period}>
        <SelectField label={a.period} value={period} onChange={(e) => set({ period: e.target.value === "week" ? "" : e.target.value })}>
          {PERIODS.map((p) => (
            <option key={p} value={p}>
              {a.periods[p]}
            </option>
          ))}
        </SelectField>
        <SelectField label={a.channel} value={channel} onChange={(e) => set({ channel: e.target.value })}>
          <option value="">{a.allChannels}</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {a.channels[c]}
            </option>
          ))}
        </SelectField>
        {report && <span className="muted">{fill(a.since, { date: formatDate(report.since, lang) })}</span>}
      </div>

      {report && total && (
        <div className="analytics" style={{ opacity: loading ? 0.6 : 1 }} aria-busy={loading}>
          <section className="stats" aria-label={a.title}>
            <StatTile label={a.total.pages} value={compact(total.pages, lang)} note={a.pagesNote} />
            <StatTile label={a.total.searches} value={compact(total.searches, lang)} />
            <StatTile label={a.total.found_pct} value={pct(total.found_pct)} />
            <StatTile label={a.total.views} value={compact(total.views, lang)} />
            <StatTile label={a.total.contacts} value={compact(total.contacts, lang)} />
            <StatTile label={a.total.promos} value={compact(total.promos, lang)} />
            <StatTile label={a.total.view_per_search} value={pct(total.view_per_search)} />
            <StatTile label={a.total.contact_per_view} value={pct(total.contact_per_view)} />
          </section>

          {empty ? (
            <EmptyState title={a.noData} text={a.noDataText} />
          ) : (
            <>
              <div className="chart-grid">
                {series?.map(({ metric, points }) => (
                  <ColumnChart
                    key={metric}
                    title={fill(a.trendTitle, { metric: a.total[metric], period: a.periodWord[report.period] })}
                    points={points}
                    lang={lang}
                    t={a}
                  />
                ))}
              </div>
              <div className="chart-grid">
                <BarList title={a.topQueries} rows={report.top_queries.map((q) => ({ name: q.query, value: q.n }))} lang={lang} empty={a.noData} />
                <BarList title={a.notFound} hint={a.notFoundHint} rows={report.not_found.map((q) => ({ name: q.query, value: q.n }))} lang={lang} empty={a.noData} />
                <BarList
                  title={a.topStores}
                  rows={report.top_stores.map((st) => ({
                    name: st.store__name,
                    value: st.views,
                    extra: `${a.colContacts}: ${compact(st.contacts, lang)} · ${a.colConversion}: ${pct(st.contact_per_view)}`,
                  }))}
                  lang={lang}
                  empty={a.noData}
                />
              </div>
            </>
          )}

          <section className="panel form-section" aria-labelledby="content-title">
            <h2 id="content-title">{a.contentTitle}</h2>
            <Meter label={fill(a.contentMeter, { pct: report.content_pct })} value={report.content_pct} />
            {report.content_gaps.length === 0 ? (
              <p className="muted">{a.noGaps}</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <caption>{a.contentGaps}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{a.colStore}</th>
                      <th scope="col">{a.colMissing}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.content_gaps.map((gap) => (
                      <tr key={gap.store}>
                        <th scope="row">{gap.store}</th>
                        <td>{missingText(gap.missing)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense>
      <AnalyticsView />
    </Suspense>
  );
}
