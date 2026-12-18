import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import type { Locale } from "./locale";

// Both files must have the same keys; TypeScript checks ru against uz's shape (and lib/i18n.test.ts at run time).
export type Dictionary = typeof uz;
const dictionaries: Record<Locale, Dictionary> = { uz, ru: ru satisfies Dictionary };

export function getDictionary(lang: Locale): Dictionary {
  return dictionaries[lang];
}

/** Replace {name} placeholders: fill("{from}–{to} / {total}", { from: 1, to: 20, total: 60 }) */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
}
