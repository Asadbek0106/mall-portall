"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { api } from "../lib/api";
import { fill } from "../lib/i18n";
import { COUNT_EVENT, NOTIFY_EVENT, newRequest, POLL_MS, type Notifications } from "../lib/notifications";
import { useSession } from "./Session";
import { useToast } from "./ui/Toast";

/**
 * Tenant requests staff should know about (lib/notifications.ts); null = unknown or not this role's work. Asked on every page change,
 * every 30 s while the tab is visible, when the tab is opened again and after a decision. A request that arrives
 * meanwhile also shows a short message. The server does not count these calls as activity (config/sessions.py).
 */
export function useNotifications(): Notifications | null {
  const { t, can } = useSession();
  const toast = useToast();
  const pathname = usePathname();
  const allowed = can("bot.view_submission");
  const [data, setData] = useState<Notifications | null>(null);
  const last = useRef<Notifications | null>(null);
  const calls = useRef(0);

  useEffect(() => {
    if (!allowed) return;
    let alive = true;
    const load = () => {
      if (document.hidden) return;
      const call = ++calls.current;
      api<Notifications>("notifications")
        .then((next) => {
          if (!alive || call !== calls.current) return; // a newer call is on its way: this answer may be old
          const added = newRequest(last.current, next);
          last.current = next;
          setData(next);
          window.dispatchEvent(new CustomEvent(COUNT_EVENT, { detail: next.pending }));
          if (added) toast("info", fill(t.notifications.arrived, { store: added.store_name, kind: t.kinds[added.kind] }));
        })
        .catch(() => {}); // a background call stays silent; the next click shows a real problem
    };
    load();
    const timer = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    window.addEventListener(NOTIFY_EVENT, load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener(NOTIFY_EVENT, load);
    };
  }, [allowed, pathname, t, toast]);

  return data;
}
