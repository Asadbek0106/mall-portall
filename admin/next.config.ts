import type { NextConfig } from "next";

// The browser talks only to this app. /api/admin/* is passed to Django on the server side, so Django's
// session cookie (httpOnly) and CSRF cookie belong to this origin: no CORS, no token in localStorage
// (docs/ARCHITECTURE.md §3.2, decision 2026-12-18). The admin API itself comes in Stage 12.
const API_URL = process.env.API_URL ?? "http://localhost:8000";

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
        ],
      },
    ];
  },
};

export default nextConfig;
