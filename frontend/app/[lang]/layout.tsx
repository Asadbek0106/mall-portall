import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import BrandName from "../../components/BrandName";
import LangSwitcher from "../../components/LangSwitcher";
import Logo from "../../components/Logo";
import NavLinks from "../../components/NavLinks";
import SiteFooter from "../../components/SiteFooter";
import { ClickTracker, PageViewTracker } from "../../components/Track";
import TelegramMiniApp from "../../components/TelegramMiniApp";
import { getDictionary } from "../../lib/i18n";
import { isLocale, LOCALES } from "../../lib/locale";
import { siteMetadata } from "../../lib/openGraph";
import { siteUrl } from "../../lib/sitemap";
import "../globals.css";

// No web fonts: tokens.css gives system fonts (decision of 2026-12-16; Inter and Lora removed 2026-12-26).

// Rebuild every page at most once a minute (ISR). Set on the layout, not only on fetch(), so a page that
// was built while the backend was down (error notice) is also rebuilt instead of staying broken forever.
export const revalidate = 60;

// Only /uz and /ru exist; any other first segment is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return siteMetadata(lang, { siteName: t.siteName, tagline: t.tagline, description: t.stores.intro }, siteUrl(process.env.SITE_URL));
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
    <html lang={lang}>
      <body>
        <TelegramMiniApp />
        <ClickTracker lang={lang} />
        <PageViewTracker lang={lang} />
        {/* WCAG 2.4.1: keyboard users jump past the header and menu. */}
        <a href="#main" className="skip-link">
          {t.skipToContent}
        </a>
        <header className="site-header">
          <div className="container header-row">
            <Link href={`/${lang}`} className="brand">
              <Logo />
              <span className="brand-text">
                <BrandName name={t.siteName} />
                <span className="brand-tag">{t.tagline}</span>
              </span>
            </Link>
            <NavLinks
              label={t.menu.label}
              openLabel={t.menu.open}
              closeLabel={t.menu.close}
              links={[
                { href: `/${lang}`, text: t.nav.home },
                { href: `/${lang}/stores`, text: t.nav.stores },
                { href: `/${lang}/map`, text: t.nav.map },
                { href: `/${lang}/3d`, text: t.nav.demo3d },
                { href: `/${lang}/promotions`, text: t.nav.promotions },
                { href: `/${lang}/about`, text: t.nav.about },
              ]}
              tenantLink={{ href: `/${lang}/cabinet`, text: t.nav.cabinet }}
            />
            <Suspense fallback={null}>
              <LangSwitcher current={lang} names={t.langName} />
            </Suspense>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="container main">{children}</main>
        <SiteFooter lang={lang} t={t} />
      </body>
    </html>
  );
}
