import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { readImage } from "@/lib/server/uploads";

// Widths the site asks for (next/image's sizes); any other request is rounded up to one of these.
const WIDTHS = [64, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048];
const CACHE = "public, max-age=31536000, s-maxage=31536000, immutable";

/**
 * Serves uploaded images from the database, optionally resized (?w=640). Each address never
 * changes, so browsers and Vercel's CDN keep it for a year and the database is rarely asked twice.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const image = await readImage(file.replace(/\.webp$/, ""));
  if (!image) return new NextResponse("Not found", { status: 404 });
  let body: Buffer = image.data;
  const asked = Number(req.nextUrl.searchParams.get("w"));
  if (asked > 0) {
    const width = WIDTHS.find((w) => w >= asked) ?? WIDTHS[WIDTHS.length - 1];
    body = await sharp(image.data).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  }
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": CACHE,
      "CDN-Cache-Control": CACHE,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
