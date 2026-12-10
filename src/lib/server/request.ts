import "server-only";
import { headers } from "next/headers";

export async function requestMeta() {
  const h = await headers();
  // x-real-ip is set by the hosting platform; fall back to the first forwarded address.
  const ip = h.get("x-real-ip")?.trim() || (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  return { ip, userAgent: h.get("user-agent")?.slice(0, 300) ?? null };
}

export { siteUrl } from "@/lib/site-url";
