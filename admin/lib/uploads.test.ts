import { describe, expect, it } from "vitest";

import ru from "../messages/ru.json";
import uz from "../messages/uz.json";
import { imageTooBig, MAX_IMAGE_BYTES } from "./uploads";

describe("image size check before upload", () => {
  it("lets 4 MB through and stops one byte more", () => {
    expect(imageTooBig({ size: MAX_IMAGE_BYTES })).toBe(false);
    expect(imageTooBig({ size: MAX_IMAGE_BYTES + 1 })).toBe(true);
  });
  it("stays below the size the Vercel proxy drops (about 4.4 MB)", () => {
    expect(MAX_IMAGE_BYTES).toBeLessThan(4.4 * 1024 * 1024);
  });
  it("has the message and the 4 MB hints in both languages", () => {
    for (const m of [uz, ru]) {
      expect(m.uploads.tooBig).toMatch(/4/);
      for (const hint of [m.promotions.bannerHint, m.stores.photosHint]) expect(hint).toMatch(/4/);
    }
  });
});
