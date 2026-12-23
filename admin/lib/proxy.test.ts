import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { config, proxy } from "../proxy";

const runs = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

describe("proxy", () => {
  beforeEach(() => vi.stubEnv("PANEL_PROXY_SECRET", "s3cret"));
  afterEach(() => vi.unstubAllEnvs());

  it.each(["/api/admin/auth/login", "/api/ADMIN/auth/login", "/api/admin/AUTH/otp/verify", "/api/admin/auth%2Flogin"])(
    "names the visitor on %s",
    (path) => {
      expect(runs(path)).toBe(true);
      const request = new NextRequest(`https://admin.example${path}`, { headers: { "x-forwarded-for": "203.0.113.7" } });
      const response = proxy(request);
      expect(response?.headers.get("x-middleware-request-x-panel-client-ip")).toBe("203.0.113.7");
      expect(response?.headers.get("location")).toBeNull();
    },
  );

  it("still sends pages to a language and leaves Next's own files alone", () => {
    expect(proxy(new NextRequest("https://admin.example/stores"))?.headers.get("location")).toMatch(/\/(uz|ru)\/stores$/);
    expect(runs("/_next/static/a.js")).toBe(false);
  });
});
