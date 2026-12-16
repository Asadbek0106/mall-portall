import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import { clientKey, createLimiter, isAuthorized, SECRET_HEADER } from "../../../lib/revalidate";

// The secret is server-side only (no NEXT_PUBLIC_ prefix). Same value is set on the backend.
const allow = createLimiter(30, 60_000);

/**
 * POST /api/revalidate with header x-revalidate-secret: rebuilds every /uz and /ru page on its next visit.
 * Called by Django after an admin saves content, so changes show up at once instead of within 60 s.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return NextResponse.json({ error: "revalidation is not configured" }, { status: 503 });
  if (!allow(clientKey(request.headers.get("x-forwarded-for")))) {
    return NextResponse.json({ error: "too many requests" }, { status: 429, headers: { "Retry-After": "60" } });
  }
  if (!isAuthorized(request.headers.get(SECRET_HEADER), secret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  // Every page lives under the [lang] layout, so one call covers stores, map, promotions, home and about.
  revalidatePath("/[lang]", "layout");
  return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
}
