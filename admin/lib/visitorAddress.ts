// Server-side only (used by proxy.ts). Django sees every panel request coming from Vercel's address, so without this
// all staff would share one login limit. The secret proves to Django that the address was written by this app and not
// by the caller (backend/config/ratelimit.py). Never a NEXT_PUBLIC_ variable.
export const ADDRESS_HEADER = "x-panel-client-ip";
export const SECRET_HEADER = "x-panel-proxy-secret";

/**
 * The request headers to send on to Django: the visitor's address with the secret, or neither.
 * Whatever the caller put in these two headers is always dropped. Only on Vercel (`onVercel`, from the VERCEL variable
 * Vercel sets at build and run time): Vercel writes X-Forwarded-For itself, while a self-hosted Next keeps the value the
 * caller sent, and signing that with the secret would let anyone pick a new address per try (review 2026-12-23, B2).
 */
export function withVisitorAddress(incoming: Headers, secret: string | undefined, onVercel: boolean): Headers {
  const headers = new Headers(incoming);
  headers.delete(ADDRESS_HEADER);
  headers.delete(SECRET_HEADER);
  const address = incoming.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (onVercel && secret && address) {
    headers.set(ADDRESS_HEADER, address);
    headers.set(SECRET_HEADER, secret);
  }
  return headers;
}
