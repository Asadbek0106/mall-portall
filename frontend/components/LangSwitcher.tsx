"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { LOCALES, switchLocalePath, type Locale } from "../lib/locale";

// Keeps the same page and the same filters when the language changes.
export default function LangSwitcher({ current, names }: { current: Locale; names: Record<Locale, string> }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  return (
    <ul className="lang-switch">
      {LOCALES.map((lang) => (
        <li key={lang}>
          {lang === current ? (
            <span aria-current="true" lang={lang}>
              {lang.toUpperCase()}
            </span>
          ) : (
            <Link href={`${switchLocalePath(pathname, lang)}${query ? `?${query}` : ""}`} hrefLang={lang} lang={lang} title={names[lang]}>
              {lang.toUpperCase()}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
