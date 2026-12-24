import type { NextConfig } from "next";

const BRIDGE = process.env.BRIDGE_URL || "https://bridge.omelora.org";
/**
 * Set CLUBS_MOVED=1 once Bridge takes registrations. Old sign-up and invite links then open there.
 * The portal, results and admin stay here so Phase 1 clubs can finish.
 */
const moved = process.env.CLUBS_MOVED === "1" ? [
  { source: "/join/:code([a-zA-Z0-9]{14})", destination: `${BRIDGE}/join?invite=:code`, permanent: false },
  { source: "/signup", destination: `${BRIDGE}/join`, permanent: false },
  { source: "/teams/register", destination: `${BRIDGE}/join`, permanent: false },
  { source: "/register", destination: `${BRIDGE}/join`, permanent: false },
  { source: "/register/:project((?!finish|thanks|welcome).*)", destination: `${BRIDGE}/join/:project`, permanent: false },
] : [];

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
    return [{ source: "/projects/:path*", destination: "https://www.omelora.org/projects/:path*", permanent: true }, ...moved];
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
