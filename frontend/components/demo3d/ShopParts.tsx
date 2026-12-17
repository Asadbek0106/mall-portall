// Shop pieces shared by the 3D mode and the list fallback: status badge, contact buttons, drawings, card, detail.
// No three.js here, so the list works on phones without WebGL and loads fast.
import type { MouseEvent } from "react";

import { telegramHref, telHref } from "../../lib/contact";
import { BUILDING_D, BUILDING_W, CATEGORIES, getBuilding, shopsOn, type Shop } from "../../lib/demo3d/data";
import { shopStatus, type ShopStatus } from "../../lib/demo3d/status";
import { telegramWebApp } from "../../lib/demo3d/telegram";
import type { Dictionary } from "../../lib/i18n";
import { fill } from "../../lib/i18n";
import { tr, type Locale } from "../../lib/locale";

export type T3 = Dictionary["demo3d"];

const STATUS_TEXT: Record<ShopStatus, keyof T3> = {
  open: "statusOpen",
  closed_now: "statusClosedNow",
  temporarily_closed: "statusTemporarilyClosed",
};

// WCAG 1.4.1: colour is never the only signal; every status also has its own icon shape and its text.
export function StatusIcon({ status }: { status: ShopStatus }) {
  const common = { width: 14, height: 14, viewBox: "0 0 16 16", "aria-hidden": true, focusable: false } as const;
  if (status === "open")
    return (
      <svg {...common}>
        <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (status === "closed_now")
    return (
      <svg {...common}>
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 4.5V8l2.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4 12L12 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function StatusBadge({ shop, now, t }: { shop: Shop; now: Date | null; t: T3 }) {
  // The status depends on the clock, so it is only shown after the page runs in the browser (no hydration mismatch).
  if (!now) return <span className="d3-status d3-status--unknown">{t.statusUnknown}</span>;
  const status = shopStatus(shop, now);
  return (
    <span className={`d3-status d3-status--${status}`}>
      <StatusIcon status={status} />
      {t[STATUS_TEXT[status]]}
    </span>
  );
}

export function ContactButtons({ shop, t }: { shop: Shop; t: T3 }) {
  // Inside Telegram a t.me link must go through the Mini App API, otherwise it may open inside the web view.
  function onTelegram(e: MouseEvent<HTMLAnchorElement>) {
    const app = telegramWebApp();
    if (!app) return;
    e.preventDefault();
    app.openTelegramLink(e.currentTarget.href);
  }
  return (
    <div className="d3-contacts">
      <a className="d3-btn d3-btn--accent" href={telHref(shop.phone)} aria-label={`${t.call}: ${shop.name}, ${shop.phone}`}>
        <span aria-hidden="true">📞</span> {t.call}
      </a>
      <a
        className="d3-btn"
        href={telegramHref(shop.telegram)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onTelegram}
        aria-label={`${t.telegram}: ${shop.name}`}
      >
        <span aria-hidden="true">✈</span> {t.telegram}
      </a>
      <span className="d3-phone">{shop.phone}</span>
    </div>
  );
}

export function locationText(shop: Shop, lang: Locale, t: T3): string {
  return `${tr(getBuilding(shop.building)!.name, lang)}, ${fill(t.floorN, { n: shop.floor })}`;
}

/**
 * Shop front drawing in the style of the reference image (stone columns, dark frame, black sign board with a coloured
 * badge, warm lit glass). Stands in for a photo until real photos exist (OPEN_QUESTIONS #26).
 */
export function ShopPhoto({ shop, label }: { shop: Shop; label: string }) {
  const c = CATEGORIES[shop.category].color;
  return (
    <svg className="d3-art" viewBox="0 0 160 100" role="img" aria-label={label}>
      <rect width="160" height="100" fill="#2A3346" />
      <rect x="0" y="92" width="160" height="8" fill="#6B6F77" />
      {/* Stone columns and dark frame */}
      <rect x="8" y="8" width="144" height="84" fill="#2B2D33" />
      <rect x="8" y="8" width="10" height="84" fill="#DDD5C7" />
      <rect x="142" y="8" width="10" height="84" fill="#DDD5C7" />
      <rect x="19" y="8" width="1.5" height="84" fill="#C9A25E" />
      <rect x="139.5" y="8" width="1.5" height="84" fill="#C9A25E" />
      {/* Upper floor glass */}
      <rect x="22" y="12" width="116" height="20" fill="#E8C48C" />
      {[51, 80, 109].map((x) => (
        <rect key={x} x={x} y="12" width="1.5" height="20" fill="#2B2D33" />
      ))}
      {/* Sign board */}
      <rect x="30" y="36" width="100" height="14" fill="#15171C" />
      <rect x="33" y="38" width="10" height="10" fill={c} />
      <text x="38" y="46.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#F7F2F0" fontFamily="sans-serif">
        {shop.name[0]}
      </text>
      <text x="48" y="46.5" fontSize="8" fontWeight="700" fill="#F7F2F0" fontFamily="sans-serif" textLength={Math.min(78, shop.name.length * 5.6)}>
        {shop.name.toUpperCase()}
      </text>
      {/* Ground floor shop window with a door in the middle */}
      <rect x="22" y="54" width="116" height="38" fill="#E8C48C" />
      <rect x="70" y="60" width="20" height="32" fill="#4A3B2A" opacity="0.8" />
      {[46, 70, 90, 114].map((x) => (
        <rect key={x} x={x} y="54" width="1.5" height="38" fill="#2B2D33" />
      ))}
      <rect x="28" y="70" width="30" height="16" fill={c} opacity="0.45" />
      <rect x="102" y="70" width="30" height="16" fill={c} opacity="0.45" />
    </svg>
  );
}

/** 2D plan of the floor with this shop filled in. Uses the full id, never the name or the number. */
export function ShopPlan({ shop, label }: { shop: Shop; label: string }) {
  const k = 10; // 1 m = 10 units
  const ox = (BUILDING_W * k) / 2;
  const oz = (BUILDING_D * k) / 2;
  return (
    <svg className="d3-art" viewBox={`-6 -6 ${BUILDING_W * k + 12} ${BUILDING_D * k + 12}`} role="img" aria-label={label}>
      <rect x="-6" y="-6" width={BUILDING_W * k + 12} height={BUILDING_D * k + 12} fill="#242D3F" />
      <rect x="0" y="0" width={BUILDING_W * k} height={BUILDING_D * k} fill="none" stroke="#F7F2F0" strokeOpacity="0.5" />
      {shopsOn(shop.building, shop.floor).map((s) => {
        const mine = s.id === shop.id;
        return (
          <rect
            key={s.id}
            data-shop={s.id}
            data-selected={mine ? "true" : undefined}
            x={ox + (s.rect.x - s.rect.w / 2) * k + 2}
            y={oz + (s.rect.z - s.rect.d / 2) * k + 2}
            width={s.rect.w * k - 4}
            height={s.rect.d * k - 4}
            fill={mine ? "#BC7D6B" : "#36425A"}
            stroke={mine ? "#F7F2F0" : "none"}
            strokeWidth="2"
          />
        );
      })}
      <text
        x={ox + shop.rect.x * k}
        y={oz + shop.rect.z * k + 4}
        textAnchor="middle"
        fontSize="12"
        fill="#1A212F"
        fontFamily="sans-serif"
        fontWeight="700"
      >
        {`${shop.rect.w} × ${shop.rect.d} m`}
      </text>
    </svg>
  );
}

/** Interior drawing: shelves or tables depending on the category. */
export function ShopInterior({ shop, label }: { shop: Shop; label: string }) {
  const c = CATEGORIES[shop.category].color;
  const cafe = shop.category === "cafe";
  return (
    <svg className="d3-art" viewBox="0 0 160 100" role="img" aria-label={label}>
      <rect width="160" height="100" fill="#242D3F" />
      <path d="M0 70 L160 70 L160 100 L0 100Z" fill="#2E3950" />
      {cafe
        ? [30, 80, 130].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="66" rx="16" ry="5" fill={c} />
              <rect x={x - 2} y="66" width="4" height="18" fill={c} opacity="0.7" />
            </g>
          ))
        : [16, 62, 108].map((x) => (
            <g key={x}>
              <rect x={x} y="20" width="36" height="52" fill="none" stroke={c} strokeWidth="2" />
              {[34, 48, 62].map((y) => (
                <rect key={y} x={x + 4} y={y - 8} width="28" height="6" fill={c} opacity="0.55" />
              ))}
            </g>
          ))}
    </svg>
  );
}

export function ShopCard({
  shop,
  selected,
  now,
  lang,
  t,
  onSelect,
}: {
  shop: Shop;
  selected: boolean;
  now: Date | null;
  lang: Locale;
  t: T3;
  onSelect: (id: string) => void;
}) {
  return (
    <li className="d3-card" data-shop={shop.id} data-selected={selected ? "true" : undefined}>
      <ShopPhoto shop={shop} label={fill(t.photo, { name: shop.name })} />
      <div className="d3-card-body">
        <h3 className="d3-card-title">
          <button type="button" onClick={() => onSelect(shop.id)} aria-pressed={selected}>
            {shop.name}
          </button>
        </h3>
        <p className="d3-muted">
          {tr(CATEGORIES[shop.category].name, lang)} · {fill(t.areaValue, { n: shop.areaM2 })}
        </p>
        <StatusBadge shop={shop} now={now} t={t} />
        <ContactButtons shop={shop} t={t} />
      </div>
    </li>
  );
}

export function ShopDetail({ shop, now, lang, t }: { shop: Shop; now: Date | null; lang: Locale; t: T3 }) {
  return (
    <article className="d3-detail" aria-labelledby="d3-detail-title" data-shop={shop.id}>
      <p className="d3-eyebrow">{t.details}</p>
      <h2 id="d3-detail-title">{shop.name}</h2>
      <dl className="d3-facts">
        <div>
          <dt>{t.category}</dt>
          <dd>{tr(CATEGORIES[shop.category].name, lang)}</dd>
        </div>
        <div>
          <dt>{t.location}</dt>
          <dd>{locationText(shop, lang, t)}</dd>
        </div>
        <div>
          <dt>{t.area}</dt>
          <dd>{fill(t.areaValue, { n: shop.areaM2 })}</dd>
        </div>
        <div>
          <dt>{t.hours}</dt>
          <dd>
            {shop.hours.open}–{shop.hours.close}
          </dd>
        </div>
        <div>
          <dt>{t.status}</dt>
          <dd>
            <StatusBadge shop={shop} now={now} t={t} />
          </dd>
        </div>
      </dl>
      <ContactButtons shop={shop} t={t} />
      <div className="d3-gallery">
        <figure>
          <ShopPhoto shop={shop} label={fill(t.photo, { name: shop.name })} />
        </figure>
        <figure>
          <ShopPlan shop={shop} label={fill(t.plan, { name: shop.name })} />
          <figcaption>{t.concept}</figcaption>
        </figure>
        <figure>
          <ShopInterior shop={shop} label={fill(t.interior, { name: shop.name })} />
          <figcaption>{t.concept}</figcaption>
        </figure>
      </div>
    </article>
  );
}
