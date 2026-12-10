import "server-only";
import { randomBytes } from "node:crypto";
import sharp, { type OutputInfo } from "sharp";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Image storage: uploads are kept in the database (Supabase in production) and served from
 * /media/<id>.webp with a year-long cache, so no separate file service is needed.
 *
 * Every upload is checked to be a real image, turned the right way up (phone photos carry their
 * rotation separately), resized to at most 2000 px on the long side and saved as WebP. The admin
 * shrinks very large photos in the browser before sending them (see components/admin/upload.ts).
 */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_SIDE = 2000;
const TYPES: Record<string, (b: Buffer) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
  "image/avif": (b) => b.subarray(4, 12).toString("ascii").startsWith("ftypavi"),
};

export async function storeImage(file: File): Promise<string> {
  const magic = TYPES[file.type];
  if (!magic) throw new Error("Upload a JPEG, PNG, WebP or AVIF image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Images must be 8 MB or smaller.");
  const input = Buffer.from(await file.arrayBuffer());
  if (!magic(input)) throw new Error("That file isn't a valid image.");

  let out: { data: Buffer; info: OutputInfo };
  try {
    out = await sharp(input, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85, effort: 4 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new Error("That image couldn't be read. Try saving it as a JPEG and uploading again.");
  }

  const id = `${Date.now().toString(36)}${randomBytes(6).toString("hex")}`;
  await db.insert(schema.media).values({
    id,
    contentType: "image/webp",
    data: out.data,
    width: out.info.width,
    height: out.info.height,
    bytes: out.data.length,
    originalName: file.name.slice(0, 200) || null,
  });
  return `/media/${id}.webp`;
}

export async function readImage(id: string) {
  if (!/^[a-z0-9]{10,40}$/.test(id)) return null;
  const [row] = await db.select({ data: schema.media.data, contentType: schema.media.contentType }).from(schema.media).where(eq(schema.media.id, id)).limit(1);
  return row ?? null;
}
