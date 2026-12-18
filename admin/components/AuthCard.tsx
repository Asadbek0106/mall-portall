"use client";

import type { ReactNode } from "react";

import LangSwitch from "./LangSwitch";
import { useLang } from "./Session";
import ThemeSwitch from "./ThemeSwitch";

export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  const { lang, t } = useLang();
  return (
    <main id="main" className="auth">
      <div className="auth__tools">
        <ThemeSwitch t={t.theme} />
        <LangSwitch lang={lang} t={t.lang} />
      </div>
      <section className="auth__card panel" aria-labelledby="auth-title">
        <p className="auth__brand">{t.appName}</p>
        <h1 id="auth-title">{title}</h1>
        {children}
      </section>
    </main>
  );
}
