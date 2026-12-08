import { NextResponse, type NextRequest } from "next/server";
import { authorize, AuthError } from "@/lib/auth/session";
import { storeImage } from "@/lib/server/uploads";
import { audit } from "@/lib/server/audit";

/** Admin image upload (products, categories, content). Requires the products or content permission. */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let admin;
  try {
    admin = await authorize(req.nextUrl.searchParams.get("scope") === "content" ? "content" : "products");
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? e.message : "Not authorised" }, { status: 401 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  try {
    const url = await storeImage(file, req.nextUrl.searchParams.get("scope") === "content" ? "content" : "products");
    await audit(admin.id, "media.upload", `Uploaded image ${file.name}`, { type: "media", id: url });
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload failed." }, { status: 400 });
  }
}
