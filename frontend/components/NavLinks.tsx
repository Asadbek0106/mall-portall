"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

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

// Main menu; marks the current section for screen readers and with an underline.
// tenantLink appears only in the Mini App of a person linked to a store, first, because the menu scrolls sideways on
// phones. It is only a link: the cabinet itself checks who they are.
export default function NavLinks({ label, links, tenantLink }: { label: string; links: Item[]; tenantLink: Item }) {
  const tenant = useSyncExternalStore(onTenantChange, isTenant, () => false);
  const pathname = usePathname();
  return (
    <nav className="main-nav" aria-label={label}>
      <ul>
        {(tenant ? [tenantLink, ...links] : links).map((l) => {
          const current = pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={current ? "page" : undefined}>
                {l.text}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
