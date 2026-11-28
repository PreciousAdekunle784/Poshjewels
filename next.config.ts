import type { NextConfig } from "next";

/**
 * Remote image hosts are added here when real assets arrive — for example the Medusa backend or
 * a media CDN. List them in NEXT_PUBLIC_IMAGE_HOSTS (comma-separated hostnames).
 */
const imageHosts = (process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Temporary stock photography is resized by its own CDN through a custom loader (src/lib/temp-photo.ts).
    remotePatterns: imageHosts.map((hostname) => ({ protocol: "https" as const, hostname })),
  },
};

export default nextConfig;
