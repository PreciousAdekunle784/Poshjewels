import type { MetadataRoute } from "next";
import { commerce } from "@/lib/commerce";
import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

const SITE_URL = siteUrl();

/** Public pages, departments, categories and real products. Development samples are left out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [departments, products] = await Promise.all([commerce.listDepartments(), commerce.listProducts()]);
  const pages = ["", "/shop", "/sale", "/new-arrivals", "/about", "/contact", "/delivery", "/returns", "/privacy", "/terms"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}` })),
    ...departments.flatMap((d) => [{ url: `${SITE_URL}/shop/${d.handle}` }, ...d.categories.map((c) => ({ url: `${SITE_URL}/shop/${d.handle}/${c.handle}` }))]),
    ...products.filter((p) => !p.isPlaceholder).map((p) => ({ url: `${SITE_URL}/products/${p.handle}`, lastModified: p.createdAt })),
  ];
}
