import type { NextConfig } from "next";

/**
 * Uploaded photos are served by the site itself (/media/…, stored in the database). Extra remote
 * image hosts, e.g. a media CDN, can be listed in NEXT_PUBLIC_IMAGE_HOSTS (comma-separated).
 */
const imageHosts = (process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  // The embedded local database ships its own WebAssembly files; load it from node_modules as-is.
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    formats: ["image/avif", "image/webp"],
    // Temporary stock photography is resized by its own CDN through a custom loader (src/lib/temp-photo.ts).
    remotePatterns: [
      ...imageHosts.map((hostname) => ({ protocol: "https" as const, hostname })),
    ],
  },
};

export default nextConfig;
