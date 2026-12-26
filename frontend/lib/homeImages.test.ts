import { describe, expect, it } from "vitest";

import { CATEGORY_SIZES, categoryImage } from "./homeImages";

describe("categoryImage", () => {
  it("gives each of the five categories a phone (480w) and a computer (800w) file", () => {
    for (const slug of ["kiyim", "poyabzal", "kosmetika", "elektronika", "kafe"]) {
      expect(categoryImage(slug)).toEqual({
        src: `/home/${slug}.webp`,
        srcSet: `/home/${slug}-480.webp 480w, /home/${slug}.webp 800w`,
      });
    }
  });
  it("asks for the small file only on phones", () => {
    expect(CATEGORY_SIZES).toBe("(max-width: 599px) 160px, 800px");
  });
  it("gives nothing for a category the admin adds later, so its card uses the plain look", () => {
    expect(categoryImage("sport")).toBeNull();
    expect(categoryImage("")).toBeNull();
    expect(categoryImage("../hero")).toBeNull();
  });
});
