import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sunrise ships TypeScript source; transpile it for the Next.js bundler
  transpilePackages: ["@omelora/sunrise"],
  // omelora.org forwards /projects/* here (Next.js multi-zones). The prefix keeps
  // this app's JS and CSS from colliding with omelora.org's own /_next files.
  assetPrefix: "/projects-static",
  // Pages already opened stay ready for a moment, so going back to one is instant.
  experimental: {
    staleTimes: { dynamic: 30, static: 60 },
    // Event photos are shrunk in the browser first, so each one fits easily.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
