"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { TENANT_EVENT, TENANT_FLAG } from "../lib/cabinet";

function onTenantChange(callback: () => void) {
  window.addEventListener(TENANT_EVENT, callback);
  return () => window.removeEventListener(TENANT_EVENT, callback);
}
function isTenant() {
  try {
    return sessionStorage.getItem(TENANT_FLAG) === "1";
  } catch {
    return false; // storage blocked
  }
}

type Item = { href: string; text: string };

/** The home page is current only on its own address: every other page starts with "/uz" too. */
export function isCurrent(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  return href.split("/").length > 2 && pathname.startsWith(`${href}/`);
}

// Main menu; marks the current section for screen readers and with an underline. On phones and tablets it opens from a
// button (CSS hides the list below 900px); on computers the button is hidden and the list is always there.
// tenantLink appears only in the Mini App of a person linked to a store, first.
// It is only a link: the cabinet itself checks who they are.
export default function NavLinks({
  label,
  openLabel,
  closeLabel,
  links,
  tenantLink,
}: {
  label: string;
  openLabel: string;
  closeLabel: string;
  links: Item[];
  tenantLink: Item;
}) {
  const tenant = useSyncExternalStore(onTenantChange, isTenant, () => false);
  const pathname = usePathname();
  // The page the menu was opened on: after moving to another page it no longer matches, so the menu is closed.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    const onPress = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpenOn(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  return (
    <nav className="main-nav" aria-label={label} ref={root}>
      <button
        type="button"
        ref={button}
        className="menu-button"
        aria-expanded={open}
        aria-controls="main-menu"
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpenOn(open ? null : pathname)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      <ul id="main-menu" data-open={open}>
        {(tenant ? [tenantLink, ...links] : links).map((l) => (
          <li key={l.href}>
            {/* Closes also when the link leads to the page that is already open. */}
            <Link href={l.href} aria-current={isCurrent(pathname, l.href) ? "page" : undefined} onClick={() => setOpenOn(null)}>
              {l.text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
