import { NextResponse, type NextRequest } from "next/server";

import { clientKey, createLimiter } from "../../../lib/revalidate";

// One call per Mini App opening; 20 a minute per visitor is plenty and stops floods.
const allow = createLimiter(20, 60_000);

/**
 * POST /api/miniapp {init_data}: forwards Telegram's Mini App launch data to Django, which checks its signature
 * with the bot token (TZ 6). The browser never calls Django directly (API_URL is server-side only).
 */
export async function POST(request: NextRequest) {
  const base = process.env.API_URL;
  if (!base) return NextResponse.json({ error: "API_URL is not set" }, { status: 503 });
  if (!allow(clientKey(request.headers.get("x-forwarded-for")))) {
    return NextResponse.json({ error: "too many requests" }, { status: 429, headers: { "Retry-After": "60" } });
  }
  let initData: unknown;
  try {
    initData = (await request.json())?.init_data;
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  if (typeof initData !== "string" || initData.length === 0 || initData.length > 4096) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  try {
    const response = await fetch(`${base}/api/telegram/miniapp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ init_data: initData }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ error: "backend unavailable" }, { status: 502 });
  }
}
