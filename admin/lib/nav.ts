/**
 * The sidebar: which sections a user sees. This only HIDES links; the server refuses everything else
 * (backend/adminapi/permissions.py). Permissions come from GET /api/admin/me.
 */
export type NavKey =
  | "dashboard"
  | "stores"
  | "moderation"
  | "promotions"
  | "floors"
  | "categories"
  | "content"
  | "tenants"
  | "users"
  | "analytics"
  | "audit";
export type NavItem = { key: NavKey; path: string; perm: string | null };

export const NAV: NavItem[] = [
  { key: "dashboard", path: "", perm: null }, // cards inside follow the role (GET /dashboard)
  { key: "stores", path: "/stores", perm: "catalog.view_store" },
  { key: "moderation", path: "/moderation", perm: "bot.view_submission" },
  { key: "promotions", path: "/promotions", perm: "promotions.view_promotion" },
  { key: "floors", path: "/floors", perm: "catalog.view_floor" },
  { key: "categories", path: "/categories", perm: "catalog.view_category" },
  { key: "content", path: "/content", perm: "mallinfo.view_mallinfo" },
  { key: "tenants", path: "/tenants", perm: "bot.view_tenantinvite" },
  { key: "users", path: "/users", perm: "auth.view_user" }, // only the superadmin has it; the server checks is_superuser
  { key: "analytics", path: "/analytics", perm: "analytics.view_report" },
  { key: "audit", path: "/audit", perm: "admin.view_logentry" },
];

export function visibleNav(permissions: string[]): NavItem[] {
  const own = new Set(permissions);
  return NAV.filter((item) => item.perm === null || own.has(item.perm));
}

export function can(permissions: string[], perm: string): boolean {
  return permissions.includes(perm);
}

/** The menu item for a path: /uz/stores/12 -> "stores". */
/** The sidebar item of a path; null for pages outside the sidebar (e.g. /account, opened from the header). */
export function activeKey(pathname: string): NavKey | null {
  const section = pathname.split("/")[2] ?? "";
  return NAV.find((item) => item.path === (section ? `/${section}` : ""))?.key ?? null;
}

/** Where to go after login: only a path inside this panel (no //evil.example, no https://...). */
export function safeNext(next: string | null, lang: string): string {
  const home = `/${lang}`;
  if (!next || !next.startsWith(`${home}`) || next.startsWith("//") || next.includes("\\")) return home;
  if (next.startsWith(`${home}/login`)) return home;
  return next;
}
