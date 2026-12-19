"use client";

import { usePathname } from "next/navigation";

import { LOCALES, switchLocalePath, type Locale } from "../lib/locale";

/**
 * A plain <a>, not next/link, on purpose: the language is the [lang] segment of the ROOT layout, and a client-side
 * switch re-renders that layout (<html>, the theme script) in the browser, where React 19 refuses to run scripts and
 * warns "Encountered a script tag". A full page load gets fresh server HTML instead (docs/lessons.md 2026-12-19).
 */
export default function LangSwitch({ lang, t }: { lang: Locale; t: { label: string; uz: string; ru: string } }) {
  const pathname = usePathname() ?? `/${lang}`;
  return (
    <nav aria-label={t.label} className="row">
      {LOCALES.map((l) => (
        <a
          key={l}
          href={switchLocalePath(pathname, l)}
          lang={l}
          hrefLang={l}
          aria-current={l === lang ? "true" : undefined}
          className={`btn btn--sm ${l === lang ? "btn--secondary" : "btn--ghost"}`}
        >
          {t[l]}
        </a>
      ))}
    </nav>
  );
}
