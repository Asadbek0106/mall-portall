import { describe, expect, it } from "vitest";

import uz from "../messages/uz.json";
import { cellErrorText, fileErrorText, IMPORT_COLUMNS, templateCsv } from "./storeImport";

const t = uz.storeImport;

describe("store import texts", () => {
  it("fills the list of unknown columns", () => {
    expect(fileErrorText("unknown_columns:parol, x", t)).toContain("parol, x");
  });
  it("shows an unknown code as it came", () => {
    expect(fileErrorText("something_new", t)).toBe("something_new");
  });
  it("turns row codes into text and keeps Django messages", () => {
    expect(cellErrorText("repeated:4", t)).toContain("4");
    expect(cellErrorText("unknown:yoq", t)).toContain("yoq");
    expect(cellErrorText("Bu maydon majburiy.", t)).toBe("Bu maydon majburiy.");
  });
  it("has a text for every backend code", () => {
    for (const key of ["file_required", "too_large", "bad_type", "empty", "unknown_columns", "slug_column_required", "duplicate_columns", "too_many_rows", "too_many_columns", "not_utf8", "bad_excel"]) {
      expect(t.fileErrors).toHaveProperty(key);
    }
    for (const key of ["required", "repeated", "unknown", "bad_flag"]) expect(t.cellErrors).toHaveProperty(key);
  });
  it("template has the backend's columns", () => {
    expect(templateCsv().trim().replace("\uFEFF", "").split(",")).toEqual([...IMPORT_COLUMNS]);
  });
});
