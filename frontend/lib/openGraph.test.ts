import { describe, expect, it } from "vitest";

import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import { siteMetadata } from "./openGraph";

const texts = (d: typeof uz) => ({ siteName: d.siteName, tagline: d.tagline, description: d.stores.intro });

describe("siteMetadata (link previews in both languages)", () => {
  it("describes the Uzbek pages in Uzbek, with Russian as the other language", () => {
    const m = siteMetadata("uz", texts(uz), "https://www.mallportal.uz");
    expect(m.openGraph).toMatchObject({
      title: "Asadbek Mall — Savdo markazi",
      locale: "uz_UZ",
      alternateLocale: ["ru_RU"],
      url: "/uz",
      images: [{ url: "/home/og.jpg", width: 1200, height: 630 }],
    });
  });
  it("describes the Russian pages in Russian", () => {
    const m = siteMetadata("ru", texts(ru), "https://www.mallportal.uz");
    expect(m.openGraph).toMatchObject({ title: "Asadbek Mall — Торговый центр", locale: "ru_RU", url: "/ru" });
    expect(m.description).toBe(ru.stores.intro);
  });
  it("sets the site address, so the picture URL in the preview is absolute", () => {
    expect(String(siteMetadata("uz", texts(uz), "https://www.mallportal.uz").metadataBase)).toBe("https://www.mallportal.uz/");
  });
});
