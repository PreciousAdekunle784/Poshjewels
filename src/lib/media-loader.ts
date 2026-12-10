import { isStock, stockLoader } from "./temp-photo";

/**
 * next/image loader for uploaded photos (/media/…): the site resizes them itself (src/app/media),
 * so they don't use Vercel's metered image optimisation, whose free allowance can run out.
 */
export function mediaLoader({ src, width }: { src: string; width: number }) {
  return `${src}?w=${width}`;
}

/**
 * Props for a logo mark. The brand mark is a ready-sized WebP served as-is, and an uploaded logo
 * comes from the site's own resizer, so neither uses Vercel's metered image optimisation.
 */
export function markImage(src: string): { src: string; unoptimized: true } | { src: string } {
  if (src === "/brand/logo-mark.png" || src === "/brand/logo-mark.webp") return { src: "/brand/logo-mark.webp", unoptimized: true };
  if (src.startsWith("/media/")) return { src: `${src}?w=384`, unoptimized: true };
  return { src };
}

/** The loader for an image source: stock photos and uploads resize themselves; others use Next's. */
export const loaderFor = (src: string) => (isStock(src) ? stockLoader : src.startsWith("/media/") ? mediaLoader : undefined);
