import { Inter, Lora } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import LangSwitcher from "../../components/LangSwitcher";
import { getDictionary } from "../../lib/i18n";
import { isLocale, LOCALES } from "../../lib/locale";
import "../globals.css";

// Both fonts include Latin Extended (oʻ, gʻ) and Cyrillic.
const serif = Lora({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["500", "600"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-sans" });

// Only /uz and /ru exist; any other first segment is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    title: { default: `${t.siteName} — ${t.tagline}`, template: `%s — ${t.siteName}` },
    description: t.stores.intro,
  };
}

export default async function LangLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <html lang={lang} className={`${serif.variable} ${sans.variable}`}>
      <body>
        <header className="site-header">
          <div className="container header-row">
            <Link href={`/${lang}/stores`} className="brand">
              <span className="brand-name">{t.siteName}</span>
              <span className="brand-tag">{t.tagline}</span>
            </Link>
            <nav className="header-nav" aria-label="Menu">
              <Link href={`/${lang}/stores`}>{t.nav.stores}</Link>
              <Suspense fallback={null}>
                <LangSwitcher current={lang} names={t.langName} />
              </Suspense>
            </nav>
          </div>
        </header>
        <main className="container main">{children}</main>
        <footer className="site-footer">
          <div className="container">{t.footer}</div>
        </footer>
      </body>
    </html>
  );
}
