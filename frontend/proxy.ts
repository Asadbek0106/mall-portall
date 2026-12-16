import { NextResponse, type NextRequest } from "next/server";

import { LOCALES, pickLocale } from "./lib/locale";

// Every page lives under /uz or /ru. A path without a language gets one:
// "/" -> "/ru" for a Russian browser, otherwise "/uz"; "/stores" -> "/uz/stores".
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;

  const url = request.nextUrl.clone();
  const locale = pickLocale(request.headers.get("accept-language"));
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, API routes (/api/revalidate) and files with an extension (favicon.ico, images, maps).
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
