/** Store import (backend adminapi/store_import.py): the file's columns and the backend's codes as readable text. */
import { fill } from "./i18n";

export const IMPORT_COLUMNS = [
  "slug", "name", "categories", "zone", "phone", "telegram",
  "working_hours_uz", "working_hours_ru", "product_types_uz", "product_types_ru",
  "description_uz", "description_ru", "is_published",
] as const;

export type ImportRow = {
  row: number;
  slug: string;
  name: string;
  action: "create" | "update" | "unchanged";
  changes: string[];
  errors: Record<string, string>;
};
export type ImportResult = {
  rows: ImportRow[];
  summary: { create: number; update: number; unchanged: number; invalid: number };
  applied: boolean;
};

type Texts = { fileErrors: Record<string, string>; cellErrors: Record<string, string> };

/** "unknown_columns:parol, x" -> the text with {list} filled in; an unknown code is shown as it came. */
export function fileErrorText(code: string, t: Texts): string {
  const [key, list = ""] = code.split(/:(.*)/s);
  const text = t.fileErrors[key];
  return text ? fill(text, { list }) : code;
}

/** Row errors: our codes (required, repeated:3, unknown:x, bad_flag) or Django's own message, already readable. */
export function cellErrorText(value: string, t: Texts): string {
  const [key, rest = ""] = value.split(/:(.*)/s);
  const text = t.cellErrors[key];
  return text ? fill(text, { row: rest, list: rest }) : value;
}

/** A CSV with only the header row, for the "download template" link. BOM so Excel opens it as UTF-8. */
export function templateCsv(): string {
  return "\uFEFF" + IMPORT_COLUMNS.join(",") + "\r\n";
}
