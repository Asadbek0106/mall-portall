"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { eventFromData, track, type AnalyticsEvent } from "../lib/analytics";

/** Counts one view of the page it is on (a store card, the promotions page). Renders nothing. */
export function TrackView({ event, lang }: { event: AnalyticsEvent; lang: string }) {
  const key = JSON.stringify(event);
  // React runs effects twice in development (StrictMode); one page view must be one event.
  const sent = useRef("");
  useEffect(() => {
    if (sent.current === key) return;
    sent.current = key;
    track(JSON.parse(key) as AnalyticsEvent, lang);
  }, [key, lang]);
  return null;
}

/** Counts every page the visitor opens, also client-side navigation between pages (TZ 3 "sayt tashriflari").
 *  A tenant working in the cabinet is not a visit. */
export function PageViewTracker({ lang }: { lang: string }) {
  const path = usePathname();
  const sent = useRef(""); // StrictMode runs effects twice in development: one path = one event
  useEffect(() => {
    if (sent.current === path) return;
    sent.current = path;
    if (path !== `/${lang}/cabinet`) track({ kind: "page_view" }, lang);
  }, [path, lang]);
  return null;
}

/** One listener for the whole site: a click on an element with data-track="..." becomes an event. */
export function ClickTracker({ lang }: { lang: string }) {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = (e.target as Element | null)?.closest?.("[data-track]");
      if (!(el instanceof HTMLElement)) return;
      const event = eventFromData(el.dataset);
      if (event) track(event, lang);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [lang]);
  return null;
}
