import { Inter, Lora } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import LangSwitcher from "../../components/LangSwitcher";
import NavLinks from "../../components/NavLinks";
import { ClickTracker, PageViewTracker } from "../../components/Track";
import TelegramMiniApp from "../../components/TelegramMiniApp";
import { getMallInfo } from "../../lib/api";
import { getDictionary } from "../../lib/i18n";
import { isLocale, LOCALES, tr, type Locale } from "../../lib/locale";
import "../globals.css";

// Both fonts include Latin Extended (oʻ, gʻ) and Cyrillic.
const serif = Lora({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["500", "600"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-sans" });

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
  return {
    title: { default: `${t.siteName} — ${t.tagline}`, template: `%s — ${t.siteName}` },
    description: t.stores.intro,
  };
}

/** The footer links the privacy page only when the mall has given its text; a backend error only hides the link. */
async function hasPrivacyText(lang: Locale): Promise<boolean> {
  try {
    const mall = await getMallInfo();
    return !!(mall && tr(mall.privacy, lang));
  } catch {
    return false;
  }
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
              <span className="brand-name">{t.siteName}</span>
              <span className="brand-tag">{t.tagline}</span>
            </Link>
            <Suspense fallback={null}>
              <LangSwitcher current={lang} names={t.langName} />
            </Suspense>
          </div>
          <div className="container">
            <NavLinks
              label="Menu"
              links={[
                { href: `/${lang}/stores`, text: t.nav.stores },
                { href: `/${lang}/map`, text: t.nav.map },
                { href: `/${lang}/3d`, text: t.nav.demo3d },
                { href: `/${lang}/promotions`, text: t.nav.promotions },
                { href: `/${lang}/about`, text: t.nav.about },
              ]}
              tenantLink={{ href: `/${lang}/cabinet`, text: t.nav.cabinet }}
            />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="container main">{children}</main>
        <footer className="site-footer">
          <div className="container">
            {t.footer}
            {(await hasPrivacyText(lang)) && (
              <>
                {" · "}
                <Link href={`/${lang}/privacy`}>{t.privacy.link}</Link>
              </>
            )}
          </div>
        </footer>
      </body>
    </html>
  );
}
