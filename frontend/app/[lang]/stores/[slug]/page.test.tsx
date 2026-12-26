import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ErrorNotice from "../../../../components/ErrorNotice";
import StorePage, { generateMetadata } from "./page";

// next/navigation's notFound() throws a special error; here it throws one we can recognise.
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

const LIST = [{ slug: "bahor-beauty" }];
const STORE = { slug: "bahor-beauty", name: "Bahor Beauty", product_types: { uz: "Atir", ru: "Духи" } };
const params = (slug: string) => ({ params: Promise.resolve({ lang: "uz", slug }) });

describe("store page and a made-up address", () => {
  const fetchMock = vi.fn();
  const asked = () => fetchMock.mock.calls.map(([url]) => String(url).replace("http://api.test", ""));
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://api.test");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    fetchMock.mockImplementation((url: string) => {
      const body = url.endsWith("/api/stores") ? LIST : url.endsWith("/api/stores/bahor-beauty") ? STORE : null;
      return Promise.resolve(new Response(JSON.stringify(body), { status: body ? 200 : 404 }));
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("gives 404 for a slug that is not in the list, asking the backend only for the list", async () => {
    await expect(StorePage(params("made-up-7"))).rejects.toThrow("NOT_FOUND");
    expect(asked()).toEqual(["/api/stores"]);
  });

  it("metadata of a made-up slug asks only for the list as well", async () => {
    expect(await generateMetadata(params("made-up-7"))).toEqual({});
    expect(asked()).toEqual(["/api/stores"]);
  });

  it("a listed store still loads its own data", async () => {
    expect(await generateMetadata(params("bahor-beauty"))).toEqual({ title: "Bahor Beauty", description: "Atir" });
    expect(asked()).toEqual(["/api/stores", "/api/stores/bahor-beauty"]);
  });

  it("shows the error notice, not a 404, when the list cannot be read", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response("{}", { status: 503 })));
    const page = await StorePage(params("bahor-beauty"));
    expect(page.type).toBe(ErrorNotice);
    expect(asked()).toEqual(["/api/stores"]);
  });
});
