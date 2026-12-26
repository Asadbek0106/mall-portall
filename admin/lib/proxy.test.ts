import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { config, goesToDjango, proxy } from "../proxy";

/**
 * The login limit counts each staff member only when proxy() adds their address to a request for Django. Any path
 * that Next passes on to Django but proxy() skips would be counted under the panel server's shared address instead
 * (independent review 2026-12-23, #1). Paths with ".." are also checked against a real build: docs/decisions.md.
 */
const runs = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });
const PATHS_FOR_DJANGO = [
  "/api/admin/auth/login",
  "/api/ADMIN/auth/login",
  "/API/admin/auth/login",
  "/Api/Admin/Auth/Login",
  "/aPi/admin/auth/otp/verify",
  "/api/admin/AUTH/otp/verify",
  "/api/admin/auth%2Flogin",
  "/api/admin/auth/login;x",
  "/api/admin/auth/login%20",
  "/media/..%2Fapi/admin/auth/login",
  "/MEDIA/stores/photo.jpg",
];

function send(path: string, headers: Record<string, string> = { "x-forwarded-for": "203.0.113.7" }) {
  return proxy(new NextRequest(`https://admin.example${path}`, { headers }));
}

describe("proxy", () => {
  beforeEach(() => {
    vi.stubEnv("PANEL_PROXY_SECRET", "s3cret");
    vi.stubEnv("VERCEL", "1");
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each(PATHS_FOR_DJANGO)("runs on %s and names the visitor, with no language redirect", (path) => {
    expect(goesToDjango(path)).toBe(true);
    expect(runs(path)).toBe(true);
    const response = send(path);
    expect(response?.headers.get("x-middleware-request-x-panel-client-ip")).toBe("203.0.113.7");
    expect(response?.headers.get("x-middleware-request-x-panel-proxy-secret")).toBe("s3cret");
    expect(response?.headers.get("location")).toBeNull();
  });

  it("never passes on an address or secret the caller wrote", () => {
    const response = send("/api/admin/auth/login", {
      "x-forwarded-for": "203.0.113.7",
      "x-panel-client-ip": "6.6.6.6",
      "x-panel-proxy-secret": "guess",
    });
    expect(response?.headers.get("x-middleware-request-x-panel-client-ip")).toBe("203.0.113.7");
    expect(response?.headers.get("x-middleware-request-x-panel-proxy-secret")).toBe("s3cret");
  });

  it("without the secret sends no address at all, and drops the caller's", () => {
    vi.stubEnv("PANEL_PROXY_SECRET", "");
    const response = send("/api/admin/auth/login", { "x-forwarded-for": "203.0.113.7", "x-panel-client-ip": "6.6.6.6" });
    expect(response?.headers.get("x-middleware-request-x-panel-client-ip")).toBeNull();
    expect(response?.headers.get("x-middleware-request-x-panel-proxy-secret")).toBeNull();
  });

  it("off Vercel (Docker prod target, compose) sends neither header, even with the secret set", () => {
    vi.stubEnv("VERCEL", "");
    const response = send("/api/admin/auth/login", { "x-forwarded-for": "6.6.6.6", "x-panel-client-ip": "6.6.6.6" });
    expect(response?.headers.get("x-middleware-request-x-panel-client-ip")).toBeNull();
    expect(response?.headers.get("x-middleware-request-x-panel-proxy-secret")).toBeNull();
    expect(response?.headers.get("location")).toBeNull(); // still passed on to Django, only without the address
  });

  it("still sends pages to a language and leaves Next's own files alone", () => {
    expect(send("/stores")?.headers.get("location")).toMatch(/\/(uz|ru)\/stores$/);
    expect(send("/uz/stores")).toBeUndefined();
    expect(goesToDjango("/apiary")).toBe(false);
    expect(goesToDjango("/uz/api/x")).toBe(false);
    expect(runs("/_next/static/a.js")).toBe(false);
    expect(runs("/favicon.ico")).toBe(false);
  });
});
