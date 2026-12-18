// Telegram Mini App helpers (TZ 4: the map opens as a Telegram Mini App; TZ 6: Telegram data is checked on the
// server). Pure functions, so they are tested without Telegram (miniapp.test.ts).
import { LOCALES, type Locale } from "./locale";

/** Official SDK (https://core.telegram.org/bots/webapps). Loaded only inside Telegram. */
export const TELEGRAM_SDK = "https://telegram.org/js/telegram-web-app.js";
/** Remembers for this tab that the site was opened by Telegram (the launch data is only in the first URL). */
export const SESSION_FLAG = "tg-mini-app";

/** Telegram puts the launch data into the URL hash: #tgWebAppData=...&tgWebAppVersion=... */
export function isTelegramLaunch(hash: string): boolean {
  return /(^#|&)tgWebAppData=/.test(hash);
}

/** /uz/map?x=1 -> /ru/map?x=1 ; returns null when the path already has that language or no language. */
export function withLanguage(pathAndQuery: string, lang: Locale): string | null {
  const m = pathAndQuery.match(/^\/(uz|ru)(?=\/|\?|$)/);
  if (!m || m[1] === lang) return null;
  return `/${lang}${pathAndQuery.slice(3)}`;
}

export function isLocaleValue(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * How a tapped link should open inside Telegram: Telegram links stay in Telegram, other web links open in
 * the browser (so the Mini App is not replaced by a foreign site). Same-site links and tel: are left alone.
 */
export function linkTarget(href: string, siteOrigin: string): "telegram" | "external" | null {
  let url: URL;
  try {
    url = new URL(href, siteOrigin);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.origin === siteOrigin) return null;
  return url.hostname === "t.me" ? "telegram" : "external";
}
