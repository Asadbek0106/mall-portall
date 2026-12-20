import type { NextConfig } from "next";

// HSTS: browsers keep using https for this long. Starts at one hour; raise HSTS_SECONDS to 31536000 once the live
// site works over https (docs/DEPLOY.md). Ignored by browsers on plain http (local development).
const HSTS = `max-age=${Number(process.env.HSTS_SECONDS ?? 3600)}`;

const nextConfig: NextConfig = {
  // Produces a small self-contained server in .next/standalone for the Docker image.
  output: "standalone",
  // Local Mini App testing through the Cloudflare tunnel (docker-compose.yml, profile "tunnel"): the dev server
  // must accept its own scripts and hot reload from that address. Has no effect in production.
  allowedDevOrigins: ["*.trycloudflare.com"],
  // Photos, banners and plans uploaded in the staff panel: the API gives "/media/..." paths, Django serves the files
  // (production storage: OPEN_QUESTIONS #46). Same rewrite as in admin/next.config.ts.
  async rewrites() {
    return [{ source: "/media/:path*", destination: `${process.env.API_URL ?? "http://localhost:8000"}/media/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: HSTS },
          // No frame-ancestors / X-Frame-Options: the site also runs as a Telegram Mini App, whose clients may embed
          // it. Check inside Telegram (web and apps) after the deploy before restricting framing.
          { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
