import { NextResponse, type NextRequest } from "next/server";

import { clientKey, createLimiter } from "../../../lib/revalidate";

// A visitor makes a few events a minute; 60 per visitor stops floods that would spoil the report.
const allow = createLimiter(60, 60_000);

/**
 * POST /api/events: forwards one anonymous analytics event to Django, which validates and stores it
 * (backend/analytics). The browser never calls Django directly (API_URL is server-side only).
 */
export async function POST(request: NextRequest) {
  const base = process.env.API_URL;
  if (!base) return new NextResponse(null, { status: 503 });
  if (!allow(clientKey(request.headers.get("x-forwarded-for")))) {
    return new NextResponse(null, { status: 429, headers: { "Retry-After": "60" } });
  }
  const text = await request.text();
  if (text.length > 1000) return new NextResponse(null, { status: 413 });
  try {
    const response = await fetch(`${base}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: text,
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return new NextResponse(null, { status: response.status === 204 ? 204 : response.status });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
