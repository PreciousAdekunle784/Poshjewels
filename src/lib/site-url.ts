// The shop's public address, used in emails, payment return links, canonical URLs and the sitemap.
// Read on the server only. Set NEXT_SITE_URL in Vercel; SITE_URL and NEXT_PUBLIC_SITE_URL also work.
// Without one, the Vercel production address is used, then localhost.

const NAMES = ["NEXT_SITE_URL", "next_site_url", "SITE_URL", "NEXT_PUBLIC_SITE_URL"] as const;

/** The address set in the environment (normalised), or null when none is set or it isn't a web address. */
export function configuredSiteUrl(): string | null {
  for (const name of NAMES) {
    const raw = process.env[name]?.trim();
    if (!raw) continue;
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const url = new URL(withScheme);
      return url.origin;
    } catch {
      return null;
    }
  }
  return null;
}

export function siteUrl(): string {
  const configured = configuredSiteUrl();
  if (configured) return configured;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}
