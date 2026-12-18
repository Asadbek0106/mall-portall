/**
 * The brand is shared with the public site: app/brand-tokens.css must be an exact copy of frontend/app/tokens.css
 * (one source). And every text/background pair the admin adds must pass WCAG AA (4.5:1) in light and dark.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const here = join(__dirname, "..");
const copy = readFileSync(join(here, "app", "brand-tokens.css"), "utf-8");
// In Docker the site's file is mounted at /brand/tokens.css (docker-compose.yml); on a laptop it is next door.
const sourcePath = [join(here, "..", "frontend", "app", "tokens.css"), "/brand/tokens.css"].find(existsSync);

describe("brand tokens", () => {
  it("are an exact copy of the public site's tokens (run: cp frontend/app/tokens.css admin/app/brand-tokens.css)", () => {
    expect(sourcePath, "frontend/app/tokens.css not found").toBeDefined();
    expect(copy).toBe(readFileSync(sourcePath!, "utf-8"));
  });
});

// ---- WCAG contrast from the CSS values themselves ----
type RGB = [number, number, number];

function block(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf("\n}", start));
}

function tokens(theme: "light" | "dark"): Record<string, string> {
  const vars: Record<string, string> = {};
  const read = (text: string) => {
    for (const m of text.matchAll(/(--[\w-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  };
  read(block(copy, ":root"));
  if (theme === "dark") read(block(copy, ':root[data-theme="dark"]'));
  return vars;
}

function resolve(vars: Record<string, string>, name: string): RGB {
  let value = vars[name];
  for (let i = 0; value?.startsWith("var("); i++) value = vars[value.slice(4, -1).trim()];
  const hex = value?.match(/^#([0-9a-f]{6})$/i)?.[1];
  if (!hex) throw new Error(`${name} is not a plain colour: ${value}`);
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
}

/** color-mix(in srgb, a p%, b) as admin.css uses it. */
function mix(a: RGB, b: RGB, p: number): RGB {
  return a.map((v, i) => Math.round(v * p + b[i] * (1 - p))) as RGB;
}

function luminance(c: RGB): number {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: RGB, b: RGB): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe.each(["light", "dark"] as const)("admin text pairs, %s theme", (theme) => {
  const v = tokens(theme);
  const c = (name: string) => resolve(v, name);
  const raised = c("--color-surface-raised");
  const pairs: [string, RGB, RGB][] = [
    ["body text on page", c("--color-text"), c("--color-bg")],
    ["muted text on panel", c("--color-text-muted"), c("--color-surface")],
    ["muted text on table", c("--color-text-muted"), raised],
    ["table text on row hover", c("--color-text"), mix(c("--color-accent"), raised, 0.06)],
    ["table text on selected row", c("--color-text"), mix(c("--color-accent"), raised, 0.12)],
    ["neutral badge", c("--color-text-muted"), c("--color-surface-sunken")],
    ["accent badge", c("--color-accent"), mix(c("--color-accent"), raised, 0.14)],
    ["success badge", c("--color-success"), c("--color-success-bg")],
    ["warning badge", c("--color-warning"), c("--color-warning-bg")],
    ["danger badge", c("--color-danger"), c("--color-danger-bg")],
    ["info badge / demo banner", c("--color-info"), c("--color-info-bg")],
    ["primary button", c("--color-on-accent"), c("--color-accent")],
    ["danger button", raised, c("--color-danger")],
    ["danger text (form error) on input", c("--color-danger"), raised],
    ["placeholder on input", c("--color-text-muted"), raised],
  ];
  it.each(pairs)("%s >= 4.5:1", (_, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it("control borders >= 3:1 on inputs (WCAG 1.4.11)", () => {
    expect(contrast(c("--color-border-strong"), raised)).toBeGreaterThanOrEqual(3);
  });
});
