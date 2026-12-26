"use client";

import { useEffect, useState } from "react";

/**
 * The current time, renewed every minute and when the visitor comes back to the tab (phones stop timers in the
 * background). null until the browser runs it, so a cached page never carries an old "open now".
 */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    tick();
    const timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return now;
}
