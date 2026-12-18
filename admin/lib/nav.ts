/**
 * The sidebar: which sections a user sees. This only HIDES links; the server refuses everything else
 * (backend/adminapi/permissions.py). Permissions come from GET /api/admin/me.
 */
export type NavKey = "home" | "stores" | "moderation" | "promotions";
export type NavItem = { key: NavKey; path: string; perm: string | null };

// Stage 13a: built sections only. Floors, dashboard, content, tenants, users, analytics, audit come in 13b.
export const NAV: NavItem[] = [
  { key: "home", path: "", perm: null },
  { key: "stores", path: "/stores", perm: "catalog.view_store" },
  { key: "moderation", path: "/moderation", perm: "bot.view_submission" },
  { key: "promotions", path: "/promotions", perm: "promotions.view_promotion" },
];

export function visibleNav(permissions: string[]): NavItem[] {
  const own = new Set(permissions);
  return NAV.filter((item) => item.perm === null || own.has(item.perm));
}

export function can(permissions: string[], perm: string): boolean {
  return permissions.includes(perm);
}

/** The menu item for a path: /uz/stores/12 -> "stores". */
export function activeKey(pathname: string): NavKey {
  const section = pathname.split("/")[2] ?? "";
  return (NAV.find((item) => item.path === `/${section}`)?.key ?? "home") as NavKey;
}

/** Where to go after login: only a path inside this panel (no //evil.example, no https://...). */
export function safeNext(next: string | null, lang: string): string {
  const home = `/${lang}`;
  if (!next || !next.startsWith(`${home}`) || next.startsWith("//") || next.includes("\\")) return home;
  if (next.startsWith(`${home}/login`)) return home;
  return next;
}
