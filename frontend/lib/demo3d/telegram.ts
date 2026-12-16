// Telegram Mini App support without loading Telegram's script for every visitor:
// the script is added only when Telegram opened the page (it puts tgWebApp* launch parameters in the URL hash).

export type TelegramWebApp = {
  platform: string;
  ready(): void;
  expand(): void;
  openTelegramLink(url: string): void;
};

export const TELEGRAM_SCRIPT = "https://telegram.org/js/telegram-web-app.js";

export function launchedFromTelegram(hash: string): boolean {
  return /(^|[#&])tgWebApp(Data|Platform|Version)=/.test(hash);
}

/** The WebApp object only when we really run inside Telegram (outside it the platform is "unknown"). */
export function telegramWebApp(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  const app = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
  return app && app.platform && app.platform !== "unknown" ? app : null;
}

export function loadTelegramScript(): void {
  if (document.querySelector(`script[src="${TELEGRAM_SCRIPT}"]`)) return;
  const s = document.createElement("script");
  s.src = TELEGRAM_SCRIPT;
  s.async = true;
  s.onload = () => {
    const app = telegramWebApp();
    app?.ready();
    app?.expand();
  };
  document.head.appendChild(s);
}
