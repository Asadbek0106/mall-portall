import { notFound } from "next/navigation";
import Script from "next/script";
import type { ReactNode } from "react";

import { ToastProvider } from "../../components/ui/Toast";
import { getDictionary } from "../../lib/i18n";
import { isLocale } from "../../lib/locale";
import { THEME_SCRIPT } from "../../lib/theme";
import "../brand-tokens.css";
import "../admin.css";

// No web fonts: brand-tokens.css gives system fonts, the same as the public site (Inter and Lora removed 2026-12-26).

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return { title: { default: t.appName, template: `%s — ${t.appName}` }, robots: { index: false, follow: false } };
}

export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <html lang={lang} suppressHydrationWarning>
      <body>
        {/*
          Sets light or dark before the first paint (lib/theme.ts). next/script with beforeInteractive puts it into
          the server HTML only: a plain <script> here was re-created by React when the [lang] layout re-rendered in
          the browser (switching uz/ru), and React 19 never runs such scripts and warns about them.
        */}
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <a href="#main" className="visually-hidden">
          {t.skipToContent}
        </a>
        <ToastProvider closeLabel={t.actions.close}>{children}</ToastProvider>
      </body>
    </html>
  );
}
