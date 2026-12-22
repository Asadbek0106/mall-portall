// Loading Telegram's SDK, shared by TelegramMiniApp.tsx and the tenant cabinet. Browser only.
import { isTelegramLaunch, SESSION_FLAG, TELEGRAM_SDK } from "./miniapp";

export type WebApp = {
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

/** True in a tab that Telegram opened. Nothing of Telegram's is loaded anywhere else. */
export function insideTelegram(): boolean {
  return isTelegramLaunch(window.location.hash) || sessionStorage.getItem(SESSION_FLAG) === "1";
}

let loading: Promise<WebApp | null> | null = null;

export function loadSdk(): Promise<WebApp | null> {
  if (window.Telegram?.WebApp) return Promise.resolve(window.Telegram.WebApp);
  loading ??= new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = TELEGRAM_SDK;
    script.async = true;
    script.onload = () => resolve(window.Telegram?.WebApp ?? null);
    script.onerror = () => {
      loading = null; // a later call may try again
      script.remove();
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return loading;
}
