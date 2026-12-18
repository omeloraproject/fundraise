import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standard protections: only Omelora pages can show this one in a frame, and other sites don't learn which page someone came from.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://*.omelora.org" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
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
