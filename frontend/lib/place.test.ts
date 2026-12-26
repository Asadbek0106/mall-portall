import { describe, expect, it } from "vitest";

import { buildingsOf, mallStats, mapHref, placeLabel } from "./place";

const chinor = { code: "B", name: { uz: "Chinor", ru: "Чинор" } };
const zarafshon = { code: "C", name: { uz: "Zarafshon", ru: "Зарафшан" } };

describe("place", () => {
  it("counts blocks, floors of the mall and stores for the About page", () => {
    const floors = [1, 2, 3].flatMap((number) => [chinor, zarafshon].map((building) => ({ building, number })));
    expect(mallStats(floors, 60)).toEqual({ blocks: 2, floors: 3, stores: 60 });
  });

  it("does not count blocks when there is only one, or none", () => {
    expect(mallStats([1, 2].map((number) => ({ building: chinor, number })), 5)).toEqual({ blocks: null, floors: 2, stores: 5 });
    expect(mallStats([{ building: null, number: 1 }], 3).blocks).toBeNull();
  });

  it("lists each block once, in API order", () => {
    const floors = [{ building: chinor }, { building: chinor }, { building: zarafshon }, { building: null }];
    expect(buildingsOf(floors).map((b) => b.code)).toEqual(["B", "C"]);
  });

  it("names the block and the floor (developer, 2026-12-17: the block must be visible)", () => {
    expect(placeLabel({ building: "B", floor: 2 }, [chinor], "uz", "{n}-qavat")).toBe("Chinor · 2-qavat");
    expect(placeLabel({ building: "C", floor: 1 }, [zarafshon], "ru", "{n}-й этаж")).toBe("Зарафшан · 1-й этаж");
    expect(placeLabel({ building: null, floor: null }, [chinor], "uz", "{n}-qavat")).toBe("");
  });

  it("opens the map on the store's own block and floor", () => {
    expect(mapHref("uz", { slug: "lola-beauty", building: "B", floor: 3 })).toBe("/uz/map?building=B&floor=3&store=lola-beauty");
  });
});
