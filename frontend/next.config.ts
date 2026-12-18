import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a small self-contained server in .next/standalone for the Docker image.
  output: "standalone",
  // Local Mini App testing through the Cloudflare tunnel (docker-compose.yml, profile "tunnel"): the dev server
  // must accept its own scripts and hot reload from that address. Has no effect in production.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
