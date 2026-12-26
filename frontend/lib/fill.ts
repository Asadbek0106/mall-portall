/**
 * Replace {name} placeholders: fill("Topildi: {count}", { count: 3 }).
 * Its own file so browser code can use it without bundling both message files (lib/i18n.ts imports them).
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
}
