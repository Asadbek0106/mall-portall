import type { NextConfig } from "next";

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
};

export default nextConfig;
