import { isStock, stockLoader } from "./temp-photo";

/**
 * next/image loader for uploaded photos (/media/…): the site resizes them itself (src/app/media),
 * so they don't use Vercel's metered image optimisation, whose free allowance can run out.
 */
export function mediaLoader({ src, width }: { src: string; width: number }) {
  return `${src}?w=${width}`;
}

/** The loader for an image source: stock photos and uploads resize themselves; others use Next's. */
export const loaderFor = (src: string) => (isStock(src) ? stockLoader : src.startsWith("/media/") ? mediaLoader : undefined);
