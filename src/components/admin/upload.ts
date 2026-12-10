/**
 * Browser side of image uploads. Photos straight from a phone are often larger than the hosting
 * platform accepts in one request (about 4.5 MB), or in a format the server doesn't read (HEIC).
 * Those are redrawn here at up to 2400 px and sent as JPEG (or WebP for images with transparency);
 * the server then checks, resizes and stores them.
 */
const SEND_AS_IS = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_SEND = 3.5 * 1024 * 1024;
const MAX_SIDE = 2400;

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

async function prepare(file: File): Promise<File> {
  if (SEND_AS_IS.includes(file.type) && file.size <= MAX_SEND) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // the server will explain what's wrong with it
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  if (file.type === "image/png" || file.type === "image/webp") {
    const webp = await toBlob(canvas, "image/webp", 0.9); // keeps transparency, e.g. a logo
    if (webp?.type === "image/webp" && webp.size <= MAX_SEND) return new File([webp], `${base}.webp`, { type: "image/webp" });
  }
  for (const q of [0.9, 0.8, 0.7]) {
    const jpeg = await toBlob(canvas, "image/jpeg", q);
    if (jpeg && jpeg.size <= MAX_SEND) return new File([jpeg], `${base}.jpg`, { type: "image/jpeg" });
  }
  return file;
}

export async function uploadImage(file: File, scope: "products" | "content"): Promise<{ url?: string; error?: string }> {
  const ready = await prepare(file);
  if (ready.size > 4 * 1024 * 1024) return { error: `${file.name} is too large to upload. Try a smaller photo.` };
  const body = new FormData();
  body.append("file", ready);
  try {
    const res = await fetch(`/api/admin/uploads?scope=${scope}`, { method: "POST", body });
    if (res.status === 413) return { error: `${file.name} is too large to upload. Try a smaller photo.` };
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    return data.url ? { url: data.url } : { error: data.error ?? "Upload failed. Please try again." };
  } catch {
    return { error: "Upload failed: check your internet connection and try again." };
  }
}
