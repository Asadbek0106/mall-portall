"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { LOCALES, switchLocalePath, type Locale } from "../lib/locale";

export default function LangSwitch({ lang, t }: { lang: Locale; t: { label: string; uz: string; ru: string } }) {
  const pathname = usePathname() ?? `/${lang}`;
  return (
    <nav aria-label={t.label} className="row">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={switchLocalePath(pathname, l)}
          lang={l}
          hrefLang={l}
          aria-current={l === lang ? "true" : undefined}
          className={`btn btn--sm ${l === lang ? "btn--secondary" : "btn--ghost"}`}
        >
          {t[l]}
        </Link>
      ))}
    </nav>
  );
}
