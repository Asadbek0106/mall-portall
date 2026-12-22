"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { api } from "../lib/api";
import { fill } from "../lib/i18n";
import { activeKey, visibleNav } from "../lib/nav";
import { countText, OPEN_EVENT } from "../lib/notifications";
import DemoBadge from "./DemoBadge";
import LangSwitch from "./LangSwitch";
import { useNotifications } from "./Notifications";
import { useSession } from "./Session";
import ThemeSwitch from "./ThemeSwitch";
import Badge from "./ui/Badge";
import Button from "./ui/Button";

/** Sidebar + header. Under 960 px the sidebar becomes a drawer opened by the "Menyu" button. */
export default function AppShell({ children }: { children: ReactNode }) {
  const { me, lang, t } = useSession();
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = activeKey(pathname);
  const requests = useNotifications();
  const waiting = countText(requests?.pending ?? 0);
  const news = countText(requests?.news ?? 0);
  const name = [me.first_name, me.last_name].filter(Boolean).join(" ") || me.username;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const openList = () => window.dispatchEvent(new Event(OPEN_EVENT));

  async function logout() {
    await api("auth/logout", { method: "POST" }).catch(() => null);
    router.replace(`/${lang}/login`);
  }

  return (
    <div className="shell" data-menu={open ? "open" : "closed"}>
      <aside className="sidebar" id="sidebar" aria-label={t.nav.label}>
        <div className="sidebar__brand">
          <span className="sidebar__logo" aria-hidden="true">A</span>
          <span>{t.appName}</span>
        </div>
        <nav aria-label={t.nav.label}>
          <ul className="nav-list">
            {visibleNav(me.permissions).map((item) => (
              <li key={item.key}>
                <Link
                  href={`/${lang}${item.path}`}
                  className="nav-link"
                  aria-current={item.key === active ? "page" : undefined}
                >
                  {t.nav[item.key]}
                  {item.key === "moderation" && waiting && (
                    <span className="nav-count" aria-label={fill(t.notifications.waiting, { count: waiting })}>
                      {waiting}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <button type="button" className="shell__scrim" aria-label={t.nav.closeMenu} tabIndex={-1} onClick={() => setOpen(false)} />
      <div className="shell__main">
        <header className="topbar">
          <button
            type="button"
            className="btn btn--ghost btn--sm topbar__menu"
            aria-expanded={open}
            aria-controls="sidebar"
            onClick={() => setOpen((v) => !v)}
          >
            ☰ {t.nav.menu}
          </button>
          {waiting && (
            <Link href={`/${lang}/moderation`} className="topbar__alert" onClick={openList}>
              <span aria-hidden="true">🔔</span> {fill(t.notifications.waiting, { count: waiting })}
            </Link>
          )}
          {news && (
            <Link href={`/${lang}/moderation?status=applied`} className="topbar__alert topbar__alert--news" onClick={openList}>
              <span aria-hidden="true">🏷️</span> {fill(t.notifications.news, { count: news })}
            </Link>
          )}
          <div className="topbar__end">
            <Link
              href={`/${lang}/account`}
              className="topbar__user"
              aria-current={pathname.split("/")[2] === "account" ? "page" : undefined}
              aria-label={`${t.shell.account}: ${name}`}
            >
              <strong>{name}</strong>
              {me.role && <Badge tone="accent">{t.shell.roles[me.role]}</Badge>}
            </Link>
            {me.demo_data && <DemoBadge />}
            <ThemeSwitch t={t.theme} />
            <LangSwitch lang={lang} t={t.lang} />
            <Button size="sm" variant="ghost" onClick={logout}>
              {t.shell.logout}
            </Button>
          </div>
        </header>
        <main id="main" className="page">
          {me.demo_data && active === "dashboard" && <p className="note demo-notice">{t.demo.notice}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
