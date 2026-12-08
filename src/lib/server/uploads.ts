import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Image storage. Production: Vercel Blob (BLOB_READ_WRITE_TOKEN, added when you create a Blob store
 * in the Vercel dashboard). Local development: files in .data/uploads, served from /media/….
 */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const TYPES: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", magic: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/webp": { ext: "webp", magic: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP" },
  "image/avif": { ext: "avif", magic: (b) => b.subarray(4, 12).toString("ascii").startsWith("ftypavi") },
};
export const LOCAL_DIR = path.join(process.cwd(), ".data", "uploads");

export async function storeImage(file: File, folder: string): Promise<string> {
  const type = TYPES[file.type];
  if (!type) throw new Error("Upload a JPEG, PNG, WebP or AVIF image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Images must be 8 MB or smaller.");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!type.magic(bytes)) throw new Error("That file isn't a valid image.");
  const name = `${folder}/${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${type.ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(name, bytes, { access: "public", contentType: file.type, addRandomSuffix: false });
    return blob.url;
  }
  if (process.env.VERCEL) throw new Error("Image storage isn't connected. Create a Blob store in your Vercel project (Storage → Blob) and redeploy.");
  await mkdir(path.join(LOCAL_DIR, folder), { recursive: true });
  await writeFile(path.join(LOCAL_DIR, name), bytes);
  return `/media/${name}`;
}

export async function readLocalImage(rel: string) {
  const full = path.join(LOCAL_DIR, rel);
  if (!full.startsWith(LOCAL_DIR + path.sep)) return null;
  try {
    const data = await readFile(full);
    const ext = path.extname(full).slice(1);
    const type = Object.entries(TYPES).find(([, t]) => t.ext === ext)?.[0];
    return type ? { data, type } : null;
  } catch {
    return null;
  }
}
