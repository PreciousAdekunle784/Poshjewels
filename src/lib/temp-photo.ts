import type { ImageAsset } from "./commerce/types";

/**
 * TEMPORARY stock photography from Unsplash (Unsplash Licence), chosen to match each category until
 * brand photography is supplied. Every use is listed in TEMP-PHOTOGRAPHY.md. These photographs do
 * not show POSH JEWELS products. Delete this helper once real assets replace them.
 */
const UNSPLASH = "https://images.unsplash.com/photo-";

/**
 * next/image loader for these photographs: Unsplash's own image CDN resizes and converts them
 * (auto=format serves AVIF/WebP), so they bypass the Next.js optimiser and its quota.
 */
export function stockLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  return `${src}?w=${width}&q=${quality ?? 72}&auto=format&fit=max`;
}
export const isStock = (src: string) => src.startsWith(UNSPLASH);

export const stock = (id: string, alt: string, width = 1600, height = 2000, position?: string): ImageAsset => ({
  src: `${UNSPLASH}${id}`,
  alt,
  brief: alt,
  width,
  height,
  position,
  temporary: true,
});
