import { NextResponse, type NextRequest } from "next/server";

import { LOCALES, pickLocale } from "./lib/locale";
import { withVisitorAddress } from "./lib/visitorAddress";

// Every page lives under /uz or /ru (same rule as the public site). "/" -> "/uz" (or "/ru" for a Russian browser).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // API calls: tell Django who is asking (login limits), then next.config.ts passes the request on. All of /api/, not
  // only the login paths: the rewrite ignores letter case, so /api/ADMIN/auth/login would slip past a narrower rule.
  if (pathname.startsWith("/api/")) {
    return NextResponse.next({ request: { headers: withVisitorAddress(request.headers, process.env.PANEL_PROXY_SECRET) } });
  }
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;
  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request.headers.get("accept-language"))}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Pages (no Next internals, no files with an extension) and every API call.
  matcher: ["/((?!_next/|api/|.*\\..*).*)", "/api/:path*"],
};
