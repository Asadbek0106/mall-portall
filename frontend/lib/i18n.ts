import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import type { Locale } from "./locale";

// Both files must have the same keys; TypeScript checks ru against uz's shape.
export type Dictionary = typeof uz;
const dictionaries: Record<Locale, Dictionary> = { uz, ru: ru satisfies Dictionary };

export function getDictionary(lang: Locale): Dictionary {
  return dictionaries[lang];
}

/** Replace {name} placeholders: fill("Topildi: {count}", { count: 3 }) */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
}
