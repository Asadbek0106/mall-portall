/**
 * Anonymous analytics for the TZ 3 report: searches, store card views, contact clicks, promotion views.
 * No cookie, no id, no IP is kept: the browser sends only what happened. Django stores it (backend/analytics).
 */
import { SESSION_FLAG } from "./miniapp";

export type AnalyticsEvent =
  | { kind: "search"; query: string; results: number }
  | { kind: "store_view"; store: string }
  | { kind: "contact_click"; store: string; contact: "phone" | "telegram" }
  | { kind: "promo_view" }
  | { kind: "page_view" }; // one page opened (TZ 3 "sayt tashriflari"); not a person: no id is kept

export type Channel = "site" | "miniapp";

/** Inside the Telegram Mini App the site sets a session flag (TelegramMiniApp.tsx). */
export function channelOf(flag: string | null): Channel {
  return flag === "1" ? "miniapp" : "site";
}

/** The search box changes on every key; count a query only when it is worth counting and not the same again. */
export function searchToCount(query: string, lastCounted: string): string | null {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 100);
  return q.length >= 2 && q !== lastCounted ? q : null;
}

/** Reads a data-track-* attribute set on a link (see ClickTracker): only known values become an event. */
export function eventFromData(data: DOMStringMap): AnalyticsEvent | null {
  const { track, trackStore, trackContact } = data;
  if (track === "contact_click" && trackStore && (trackContact === "phone" || trackContact === "telegram")) {
    return { kind: "contact_click", store: trackStore, contact: trackContact };
  }
  return null;
}

export function track(event: AnalyticsEvent, lang?: string): void {
  if (typeof window === "undefined") return;
  let flag: string | null = null;
  try {
    flag = sessionStorage.getItem(SESSION_FLAG);
  } catch {
    // storage blocked: count it as the site
  }
  const body = JSON.stringify({ ...event, channel: channelOf(flag), ...(lang ? { lang } : {}) });
  // sendBeacon survives leaving the page (a click on a phone link or a Telegram link opens another app).
  const sent = navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }));
  if (!sent) {
    fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(
      () => {},
    );
  }
}
