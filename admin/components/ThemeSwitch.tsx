"use client";

import { useEffect, useState } from "react";

import { resolveTheme, THEME_KEY, type ThemeChoice } from "../lib/theme";

/** Light / dark / system. "System" follows the computer's setting, also when it changes during the day. */
export default function ThemeSwitch({ t }: { t: { label: string; light: string; dark: string; system: string } }) {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") setChoice(saved);
  }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme = resolveTheme(choice, media.matches);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [choice]);

  function change(value: ThemeChoice) {
    setChoice(value);
    if (value === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, value);
  }

  return (
    <label className="row">
      <span className="field__label theme-switch__label">{t.label}</span>
      <select className="select" style={{ width: "auto" }} value={choice} onChange={(e) => change(e.target.value as ThemeChoice)}>
        <option value="system">{t.system}</option>
        <option value="light">{t.light}</option>
        <option value="dark">{t.dark}</option>
      </select>
    </label>
  );
}
