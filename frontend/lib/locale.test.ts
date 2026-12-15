import { describe, expect, it } from "vitest";

import { pickLocale, switchLocalePath, tr } from "./locale";

describe("pickLocale", () => {
  it("chooses Russian only when it is the browser's first language", () => {
    expect(pickLocale("ru-RU,ru;q=0.9,en;q=0.8")).toBe("ru");
    expect(pickLocale("en-US,ru;q=0.5")).toBe("uz");
    expect(pickLocale(null)).toBe("uz");
  });
});

describe("switchLocalePath", () => {
  it("keeps the page when switching language", () => {
    expect(switchLocalePath("/uz/stores/nur-poyabzal", "ru")).toBe("/ru/stores/nur-poyabzal");
    expect(switchLocalePath("/ru", "uz")).toBe("/uz");
  });
});

describe("tr", () => {
  it("falls back to Uzbek when the Russian text is empty", () => {
    expect(tr({ uz: "Poyabzal", ru: "" }, "ru")).toBe("Poyabzal");
    expect(tr({ uz: "Poyabzal", ru: "Обувь" }, "ru")).toBe("Обувь");
  });
});
