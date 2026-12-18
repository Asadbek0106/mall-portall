/**
 * Light / dark / system. The choice is a display preference only (not a secret), kept in localStorage.
 * THEME_SCRIPT runs before the first paint (in <head>), so the page never flashes the wrong theme.
 */
export type ThemeChoice = "light" | "dark" | "system";
export const THEME_KEY = "admin-theme";

export function resolveTheme(choice: string | null, systemDark: boolean): "light" | "dark" {
  if (choice === "light" || choice === "dark") return choice;
  return systemDark ? "dark" : "light";
}

export const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem("${THEME_KEY}");var d=c==="dark"||(c!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}})()`;
