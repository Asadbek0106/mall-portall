import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import NavLinks, { isCurrent } from "./NavLinks";

let path = "/uz";
vi.mock("next/navigation", () => ({ usePathname: () => path }));

const links = [
  { href: "/uz", text: "Bosh sahifa" },
  { href: "/uz/stores", text: "Doʻkonlar" },
  { href: "/uz/map", text: "Xarita" },
];
const render = (at: string) => {
  path = at;
  return renderToString(
    <NavLinks label="Menyu" openLabel="Menyuni ochish" closeLabel="Menyuni yopish" links={links} tenantLink={{ href: "/uz/cabinet", text: "Kabinet" }} />,
  );
};
const current = (html: string) => [...html.matchAll(/<a[^>]*aria-current="page"[^>]*>([^<]*)</g)].map((m) => m[1]);

describe("main menu", () => {
  it("marks one page as current; home only on its own address", () => {
    expect(current(render("/uz"))).toEqual(["Bosh sahifa"]);
    expect(current(render("/uz/stores"))).toEqual(["Doʻkonlar"]);
    expect(current(render("/uz/stores/lola-qadam"))).toEqual(["Doʻkonlar"]);
    expect(isCurrent("/uz/storesx", "/uz/stores")).toBe(false);
  });
  it("starts closed, with a named button that controls the list", () => {
    const html = render("/uz");
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="main-menu"[^>]*aria-label="Menyuni ochish"/);
    expect(html).toContain('id="main-menu" data-open="false"');
  });
  it("does not show the tenant's cabinet to a visitor", () => {
    expect(render("/uz")).not.toContain("Kabinet");
  });
});
