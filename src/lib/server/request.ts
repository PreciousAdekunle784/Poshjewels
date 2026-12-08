import "server-only";
import { headers } from "next/headers";

export async function requestMeta() {
  const h = await headers();
  // x-real-ip is set by the hosting platform; fall back to the first forwarded address.
  const ip = h.get("x-real-ip")?.trim() || (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  return { ip, userAgent: h.get("user-agent")?.slice(0, 300) ?? null };
}

/** Public origin for links in emails and payment redirects. Set NEXT_PUBLIC_SITE_URL in production. */
export const siteUrl = () => {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
};
