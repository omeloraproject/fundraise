import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sunrise ships TypeScript source; transpile it for the Next.js bundler
  transpilePackages: ["@omelora/sunrise"],
  // Project pages are on omelora.org now.
  async redirects() {
    return [{ source: "/projects/:path*", destination: "https://www.omelora.org/projects/:path*", permanent: true }];
  },
  assetPrefix: "/projects-static",
  // Pages already opened stay ready for a moment, so going back to one is instant.
  experimental: {
    staleTimes: { dynamic: 30, static: 60 },
    // Event photos are shrunk in the browser first, so each one fits easily.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
