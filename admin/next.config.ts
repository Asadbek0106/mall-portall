import type { NextConfig } from "next";

// The browser talks only to this app. /api/admin/* is passed to Django on the server side, so Django's
// session cookie (httpOnly) and CSRF cookie belong to this origin: no CORS, no token in localStorage
// (docs/ARCHITECTURE.md §3.2, decision 2026-12-18). The admin API itself comes in Stage 12.
const API_URL = process.env.API_URL ?? "http://localhost:8000";
// HSTS: browsers keep using https for this long. Starts at one hour; raise HSTS_SECONDS to 31536000 once the live
// site works over https (docs/DEPLOY.md). Ignored by browsers on plain http (local development).
const HSTS = `max-age=${Number(process.env.HSTS_SECONDS ?? 3600)}`;

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      { source: "/api/admin/:path*", destination: `${API_URL}/api/admin/:path*` },
      // Uploaded photos, banners and plans for previews (Django serves them in development; deploy: OPEN_QUESTIONS #46).
      { source: "/media/:path*", destination: `${API_URL}/media/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // A staff tool: never indexed, never framed, no referrer to other sites.
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: HSTS },
          // The parts of a content security policy that do not touch scripts or styles (Next.js inline scripts
          // would need a nonce for script-src): no framing, no plugins, no foreign <base> or form targets.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
