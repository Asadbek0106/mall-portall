import { NextResponse, type NextRequest } from "next/server";

import { INIT_DATA_HEADER, isAllowed } from "../../../../lib/cabinet";
import { clientKey, createLimiter } from "../../../../lib/revalidate";

// Per visitor; Django also limits each tenant (Telegram id) and checks Telegram's signature on every call.
const allow = createLimiter(60, 60_000);
const MAX_BODY = 16 * 1024; // two titles and two texts of 1000 characters fit many times over
const NO_STORE = { "Cache-Control": "no-store" };

function refuse(error: string, status: number, headers = {}) {
  return NextResponse.json({ error }, { status, headers: { ...NO_STORE, ...headers } });
}

/**
 * /api/cabinet/... -> Django /api/telegram/cabinet/... : the browser never calls Django directly (API_URL is
 * server-side only). Forwards the signed Telegram data and nothing else from the visitor (no cookies).
 */
async function forward(request: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const base = process.env.API_URL;
  if (!base) return refuse("API_URL is not set", 503);
  if (!allow(clientKey(request.headers.get("x-forwarded-for")))) return refuse("too many requests", 429, { "Retry-After": "60" });

  const path = ((await params).path ?? []).join("/");
  if (!isAllowed(request.method, path)) return refuse("not found", 404);
  const initData = request.headers.get(INIT_DATA_HEADER) ?? "";
  if (!initData || initData.length > 4096) return refuse("no Telegram data", 401);

  let body: string | undefined;
  if (request.method !== "GET") {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return refuse("too large", 413);
    body = await request.text();
    if (body.length > MAX_BODY) return refuse("too large", 413);
  }
  const page = request.nextUrl.searchParams.get("page");
  const query = page && /^\d{1,5}$/.test(page) ? `?page=${page}` : "";
  try {
    const response = await fetch(`${base}/api/telegram/cabinet${path ? `/${path}` : ""}${query}`, {
      method: request.method,
      headers: { [INIT_DATA_HEADER]: initData, "Content-Type": "application/json" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status, headers: NO_STORE });
  } catch {
    return refuse("backend unavailable", 502);
  }
}

export { forward as GET, forward as PATCH, forward as POST };
