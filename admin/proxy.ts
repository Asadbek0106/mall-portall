import { NextResponse, type NextRequest } from "next/server";

import { LOCALES, pickLocale } from "./lib/locale";
import { withVisitorAddress } from "./lib/visitorAddress";

// Every page lives under /uz or /ru (same rule as the public site). "/" -> "/uz" (or "/ru" for a Russian browser).
/** True for every path next.config.ts may pass on to Django. Its rewrites ignore letter case, so this does too. */
export function goesToDjango(pathname: string): boolean {
  const path = pathname.toLowerCase();
  return path.startsWith("/api/") || path.startsWith("/media/");
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Requests for Django: tell it who is asking (login limits), then next.config.ts passes the request on. Checked
  // before the language redirect, in any letter case, and for /media/ too: Next resolves "/media/../api/..." only
  // after this point, so a narrower rule would let such a request reach Django without the visitor's address.
  if (goesToDjango(pathname)) {
    return NextResponse.next({ request: { headers: withVisitorAddress(request.headers, process.env.PANEL_PROXY_SECRET, Boolean(process.env.VERCEL)) } });
  }
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;
  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request.headers.get("accept-language"))}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Pages (no Next internals, no files with an extension), and everything under /api/ and /media/ in any letter case
  // (matchers are case-sensitive, the rewrites are not).
  matcher: ["/((?!_next/|[aA][pP][iI]/|[mM][eE][dD][iI][aA]/|.*\\..*).*)", "/([aA][pP][iI]/.*)", "/([mM][eE][dD][iI][aA]/.*)"],
};
