import { describe, expect, it } from "vitest";

import type { MallInfo, StoreDetail } from "./api";
import { absolute, jsonLdHtml, mallJsonLd, storeJsonLd } from "./jsonLd";

const t = (uz: string, ru = "") => ({ uz, ru });
const mall: MallInfo = { name: "Asadbek", address: t("Toshkent", "Ташкент"), working_hours: t("10:00–22:00"), phone: "+998 71 000-00-00", telegram: "", about: t(""), video_url: "", privacy: t("") };
const store: StoreDetail = {
  slug: "lola-beauty", name: "Lola Beauty", categories: [], building: "B", floor: 2, zone: "B-2-03",
  product_types: t("Kosmetika"), working_hours: t("10:00–22:00"), phone: "", telegram: "lola_beauty",
  photo_url: "/media/stores/a.png", description: t(""), photos: ["/media/stores/a.png", "/media/stores/b.png"], promotions: [],
};
const base = "https://mall.example";

describe("JSON-LD", () => {
  it("home is a ShoppingCenter in the page language, without empty fields", () => {
    const data = mallJsonLd(mall, "ru", base);
    expect(data).toMatchObject({ "@type": "ShoppingCenter", name: "Asadbek", address: "Ташкент", url: "https://mall.example/ru" });
    expect(data).not.toHaveProperty("description");
    expect(data).not.toHaveProperty("sameAs");
  });
  it("store page is a Store inside the mall, with full image addresses and no guessed fields", () => {
    const data = storeJsonLd(store, mall, "uz", base);
    expect(data).toMatchObject({ "@type": "Store", description: "Kosmetika", sameAs: ["https://t.me/lola_beauty"] });
    expect(data.image).toEqual(["https://mall.example/media/stores/a.png", "https://mall.example/media/stores/b.png"]);
    expect(data).not.toHaveProperty("telephone");
    expect(data).not.toHaveProperty("openingHours");
    expect((data.containedInPlace as Record<string, unknown>)["@type"]).toBe("ShoppingCenter");
  });
  it("keeps outside addresses and makes relative ones absolute", () => {
    expect(absolute("https://cdn.example/x.png", base)).toBe("https://cdn.example/x.png");
    expect(absolute("/media/x.png", base)).toBe("https://mall.example/media/x.png");
  });
  it("cannot close the script tag", () => {
    expect(jsonLdHtml({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});
