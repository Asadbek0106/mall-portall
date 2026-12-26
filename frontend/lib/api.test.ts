import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, isListedStore } from "./api";

function answer(status: number, body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
}

describe("isListedStore", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://api.test");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("answers from the store list alone, with no request for the slug itself", async () => {
    fetchMock.mockImplementation(() => answer(200, [{ slug: "bahor-beauty" }, { slug: "zilol-tech" }]));
    expect(await isListedStore("zilol-tech")).toBe(true);
    expect(await isListedStore("made-up-1")).toBe(false);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["http://api.test/api/stores", "http://api.test/api/stores"]);
  });

  it("throws ApiError when the list cannot be read, so no store is wrongly called missing", async () => {
    fetchMock.mockImplementation(() => answer(503, {}));
    await expect(isListedStore("bahor-beauty")).rejects.toBeInstanceOf(ApiError);
    fetchMock.mockImplementation(() => answer(404, {}));
    await expect(isListedStore("bahor-beauty")).rejects.toBeInstanceOf(ApiError);
    fetchMock.mockImplementation(() => Promise.reject(new Error("connection refused")));
    await expect(isListedStore("bahor-beauty")).rejects.toBeInstanceOf(ApiError);
  });
});
