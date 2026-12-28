// Pure link helpers, safe in both server and client components.

/** "+998 71 000-02-04" -> "tel:+998710000204" */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Only a validated username is stored (backend), so the link always points to t.me. */
export function telegramHref(username: string): string {
  return `https://t.me/${encodeURIComponent(username.replace(/^@/, ""))}`;
}

/** The mall's own Telegram bot (public name, not a secret), linked from the footer. */
export const BOT_USERNAME = "mall_portal_bot";
