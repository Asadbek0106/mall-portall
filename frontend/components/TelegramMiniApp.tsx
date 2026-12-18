"use client";

// Makes the site behave like an app when Telegram opens it as a Mini App (TZ 4, 6). In a normal browser it
// does nothing and loads nothing: the Telegram SDK is fetched only when Telegram's launch data is present.
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { isLocaleValue, isTelegramLaunch, linkTarget, SESSION_FLAG, TELEGRAM_SDK, withLanguage } from "../lib/miniapp";

type WebApp = {
  initData: string;
  ready(): void;
  expand(): void;
  isVersionAtLeast(version: string): boolean;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  openLink(url: string): void;
  openTelegramLink(url: string): void;
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
};
declare global {
  interface Window {
    Telegram?: { WebApp?: WebApp };
  }
}

const ENTRY_KEY = "tg-entry";
const LANG_CHECKED = "tg-lang-checked";

function loadSdk(): Promise<WebApp | null> {
  if (window.Telegram?.WebApp) return Promise.resolve(window.Telegram.WebApp);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = TELEGRAM_SDK;
    script.async = true;
    script.onload = () => resolve(window.Telegram?.WebApp ?? null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

/** A colour token as #RRGGBB, the only format Telegram accepts. */
function tokenHex(name: string): string | null {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  document.body.appendChild(probe);
  const rgb = getComputedStyle(probe).color.match(/\d+/g);
  probe.remove();
  if (!rgb || rgb.length < 3) return null;
  return `#${rgb.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`;
}

export default function TelegramMiniApp() {
  const router = useRouter();
  const pathname = usePathname();
  const [app, setApp] = useState<WebApp | null>(null);
  const backRef = useRef<() => void>(() => router.back());

  // 1. Start: only inside Telegram.
  useEffect(() => {
    if (isTelegramLaunch(window.location.hash)) {
      sessionStorage.setItem(SESSION_FLAG, "1");
      sessionStorage.setItem(ENTRY_KEY, window.location.pathname + window.location.search);
    }
    if (sessionStorage.getItem(SESSION_FLAG) !== "1") return;
    document.documentElement.classList.add("tg-app");
    let cancelled = false;
    loadSdk().then((wa) => {
      if (!wa || cancelled) return;
      wa.ready();
      wa.expand();
      // Telegram's own header and background in the site's colours (any colour needs Bot API 6.9+).
      if (wa.isVersionAtLeast("6.9")) {
        const header = tokenHex("--color-surface");
        const bg = tokenHex("--color-bg");
        if (header) wa.setHeaderColor(header);
        if (bg) wa.setBackgroundColor(bg);
      }
      setApp(wa);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Language: the one the person chose in the bot; Telegram's data is checked on the server first (TZ 6).
  useEffect(() => {
    if (!app?.initData || sessionStorage.getItem(LANG_CHECKED)) return;
    sessionStorage.setItem(LANG_CHECKED, "1");
    fetch("/api/miniapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ init_data: app.initData }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const lang = data?.language;
        if (!isLocaleValue(lang)) return;
        const target = withLanguage(window.location.pathname + window.location.search, lang);
        if (target) {
          sessionStorage.setItem(ENTRY_KEY, target);
          router.replace(target);
        }
      })
      .catch(() => {});
  }, [app, router]);

  // 3. Telegram's Back button: shown after the first page, goes back in the site.
  useEffect(() => {
    if (!app) return;
    const back = backRef.current;
    app.BackButton.onClick(back);
    return () => app.BackButton.offClick(back);
  }, [app]);
  useEffect(() => {
    if (!app) return;
    const here = window.location.pathname + window.location.search;
    if (here === sessionStorage.getItem(ENTRY_KEY)) app.BackButton.hide();
    else app.BackButton.show();
  }, [app, pathname]);

  // 4. Links: Telegram links stay in Telegram, other sites open in the browser instead of replacing the app.
  useEffect(() => {
    if (!app) return;
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const target = linkTarget(anchor.href, window.location.origin);
      if (!target) return;
      event.preventDefault();
      if (target === "telegram") app.openTelegramLink(anchor.href);
      else app.openLink(anchor.href);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [app]);

  return null;
}
