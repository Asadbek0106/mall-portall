"use client";

/**
 * Small chart kit for the panel, built to the dataviz method: thin 24px columns with 4px rounded tops and a
 * square baseline, hairline grid, one hue per chart (the brand accent), text in text colours only,
 * a hover/focus tooltip, and a table view as the accessible twin of every chart.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { compact, niceTicks } from "../lib/series";

export function StatTile({ label, value, note, href, hrefLabel }: { label: string; value: string; note?: string; href?: string; hrefLabel?: string }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
      {note && <span className="stat__note">{note}</span>}
      {href && hrefLabel && (
        <Link className="stat__link" href={href}>
          {hrefLabel} →
        </Link>
      )}
    </div>
  );
}

export type Point = { label: string; long: string; value: number };

type ColumnProps = {
  title: string;
  points: Point[];
  lang: string;
  t: { showTable: string; showChart: string; colPeriod: string; colValue: string };
};

const H = 200; // plot height; the axis band is added below, so the card never scrolls
const AXIS = 28;
const LEFT = 40;
const TOP = 18;

function columnPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, h, w / 2); // rounded data end, square at the baseline
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

export function ColumnChart({ title, points, lang, t }: ColumnProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState<number | null>(null);
  const [table, setTable] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry.contentRect.width))));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [table]);

  const ticks = niceTicks(Math.max(0, ...points.map((p) => p.value)));
  const top = ticks[ticks.length - 1];
  const plotW = width - LEFT - 8;
  const band = plotW / Math.max(1, points.length);
  const barW = Math.min(24, band * 0.6);
  const y = (v: number) => TOP + H - (v / top) * H;
  const every = Math.ceil(points.length / Math.max(1, Math.floor(plotW / 56))); // x labels that fit side by side
  const last = points.length - 1;
  const tip = active !== null ? points[active] : null;

  return (
    <figure className="chart panel">
      <figcaption className="chart__head">
        <h3>{title}</h3>
        <button type="button" className="btn btn--ghost btn--sm" aria-pressed={table} onClick={() => setTable((v) => !v)}>
          {table ? t.showChart : t.showTable}
        </button>
      </figcaption>
      {table ? (
        <div className="table-wrap">
          <table className="data-table">
            <caption className="visually-hidden">{title}</caption>
            <thead>
              <tr>
                <th scope="col">{t.colPeriod}</th>
                <th scope="col" className="num">
                  {t.colValue}
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.long}>
                  <th scope="row">{p.long}</th>
                  <td className="num">{compact(p.value, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="chart__plot" ref={box}>
          <svg width={width} height={TOP + H + AXIS} role="group" aria-label={title}>
            {ticks.map((tick) => (
              <g key={tick}>
                <line className="chart__grid" x1={LEFT} x2={width - 8} y1={y(tick)} y2={y(tick)} />
                <text className="chart__tick" x={LEFT - 6} y={y(tick)} dy="0.32em" textAnchor="end">
                  {compact(tick, lang)}
                </text>
              </g>
            ))}
            {points.map((p, i) => {
              const x = LEFT + i * band;
              const h = (p.value / top) * H;
              return (
                <g key={p.long}>
                  {p.value > 0 && <path className={`chart__bar${active === i ? " is-active" : ""}`} d={columnPath(x + (band - barW) / 2, y(p.value), barW, h)} />}
                  {i === last && p.value > 0 && (
                    <text className="chart__value" x={x + band / 2} y={y(p.value) - 6} textAnchor="middle">
                      {compact(p.value, lang)}
                    </text>
                  )}
                  {(i % every === 0 || i === last) && (last - i >= every || i === last) && (
                    <text className="chart__tick" x={x + band / 2} y={TOP + H + 18} textAnchor="middle">
                      {p.label}
                    </text>
                  )}
                  {/* The hit target is the whole band, bigger than the thin bar. */}
                  <rect
                    className="chart__hit"
                    x={x}
                    y={TOP}
                    width={band}
                    height={H}
                    tabIndex={0}
                    aria-label={`${p.long}: ${compact(p.value, lang)}`}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                  />
                </g>
              );
            })}
            <line className="chart__axis" x1={LEFT} x2={width - 8} y1={TOP + H} y2={TOP + H} />
          </svg>
          {tip && active !== null && (
            <div
              className="chart__tip"
              role="status"
              style={{ left: Math.min(width - 150, Math.max(0, LEFT + active * band + band / 2 - 70)), top: Math.max(0, y(tip.value) - 56) }}
            >
              <strong>{compact(tip.value, lang)}</strong>
              <span>{tip.long}</span>
            </div>
          )}
        </div>
      )}
    </figure>
  );
}

/** Ranked horizontal bars, one hue, largest first; the value sits at the bar's tip. */
export function BarList({ title, hint, rows, lang, empty }: { title: string; hint?: string; rows: { name: string; value: number; extra?: string }[]; lang: string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="chart panel" aria-label={title}>
      <div className="chart__head">
        <h3>{title}</h3>
      </div>
      {hint && <p className="muted chart__hint">{hint}</p>}
      {rows.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ol className="barlist">
          {rows.map((r) => (
            <li key={r.name}>
              <span className="barlist__name">{r.name}</span>
              <span className="barlist__track">
                <span className="barlist__bar" style={{ width: `${(100 * r.value) / max}%` }} />
                <span className="barlist__value">{compact(r.value, lang)}</span>
              </span>
              {r.extra && <span className="barlist__extra muted">{r.extra}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** One ratio against 100%: the track is a lighter step of the same hue. */
export function Meter({ label, value, children }: { label: string; value: number; children?: ReactNode }) {
  return (
    <div className="meter-block">
      <p className="meter-block__label">{label}</p>
      <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label}>
        <span className="meter__fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      {children}
    </div>
  );
}
