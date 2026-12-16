// Checks for POST /api/revalidate, kept apart from the route so they are unit-tested.
// The backend (Django) calls the route after an admin saves a store, promotion or mall info.
import { createHash, timingSafeEqual } from "node:crypto";

export const SECRET_HEADER = "x-revalidate-secret";

/**
 * True only when a secret is configured and the header matches it.
 * Both sides are hashed first so timingSafeEqual gets equal lengths and the compare time
 * does not reveal how many leading characters were right.
 */
export function isAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const a = createHash("sha256").update(header).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}

/** Fixed-window limiter in memory: at most `limit` calls per `windowMs` per key (one server instance). */
export function createLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { start: number; count: number }>();
  return function allow(key: string, now = Date.now()): boolean {
    const h = hits.get(key);
    if (!h || now - h.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      if (hits.size > 1000) hits.clear(); // never grow without bound
      return true;
    }
    h.count += 1;
    return h.count <= limit;
  };
}

/** First address in X-Forwarded-For (set by Vercel), else a shared bucket. */
export function clientKey(forwardedFor: string | null): string {
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}
