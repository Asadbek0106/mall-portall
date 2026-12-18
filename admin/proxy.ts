import { NextResponse, type NextRequest } from "next/server";

import { LOCALES, pickLocale } from "./lib/locale";

// Every page lives under /uz or /ru (same rule as the public site). "/" -> "/uz" (or "/ru" for a Russian browser).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;
  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request.headers.get("accept-language"))}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, the API proxy (/api/admin/*) and files with an extension.
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
