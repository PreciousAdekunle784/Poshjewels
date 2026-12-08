import "server-only";
import { cache } from "react";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Category, CommerceProvider, Department, ImageAsset, Product, ProductQuery, ProductTag, Variant } from "./types";

/**
 * Catalogue provider backed by the store database. The admin dashboard writes to the same tables,
 * so price, stock, image and status changes appear on the storefront on the next request.
 * Only published products in active categories are visible; a variant is purchasable when it is
 * active and has stock that isn't held by another customer's checkout.
 */
const image = (url: string | null, alt: string, position?: string | null, w = 1200, h = 1500): ImageAsset =>
  url ? { src: url, alt, brief: alt, width: w, height: h, position: position ?? undefined, temporary: url.includes("images.unsplash.com") } : { alt, brief: alt, width: w, height: h, tone: "charcoal" };

const loadDepartments = cache(async (): Promise<Department[]> => {
  const rows = await db.select().from(schema.categories).where(eq(schema.categories.active, true)).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.id));
  const tops = rows.filter((r) => r.parentId === null);
  return tops.map((d) => ({
    id: String(d.id),
    handle: d.handle,
    name: d.name,
    tagline: d.tagline,
    description: d.description,
    image: image(d.imageUrl, d.imageAlt || d.name, d.imagePosition, 1600, 2000),
    categories: rows
      .filter((c) => c.parentId === d.id)
      .map(
        (c): Category => ({ id: String(c.id), handle: c.handle, name: c.name, department: d.handle, description: c.description, image: image(c.imageUrl, c.imageAlt || c.name, c.imagePosition, 1000, 1250) }),
      ),
  }));
});

const loadProducts = cache(async (): Promise<Product[]> => {
  const departments = await loadDepartments();
  const catIndex = new Map<number, { dept: string; cat: string }>();
  for (const d of departments) for (const c of d.categories) catIndex.set(Number(c.id), { dept: d.handle, cat: c.handle });

  const rows = await db.select().from(schema.products).where(eq(schema.products.status, "published")).orderBy(asc(schema.products.id));
  const visible = rows.filter((p) => catIndex.has(p.categoryId));
  if (!visible.length) return [];
  const ids = visible.map((p) => p.id);
  const [variants, images] = await Promise.all([
    db.select().from(schema.productVariants).where(and(inArray(schema.productVariants.productId, ids), eq(schema.productVariants.active, true))).orderBy(asc(schema.productVariants.sortOrder), asc(schema.productVariants.id)),
    db.select().from(schema.productImages).where(inArray(schema.productImages.productId, ids)).orderBy(asc(schema.productImages.sortOrder), asc(schema.productImages.id)),
  ]);

  return visible
    .map((p): Product | null => {
      const loc = catIndex.get(p.categoryId)!;
      const vs: Variant[] = variants
        .filter((v) => v.productId === p.id)
        .map((v) => ({
          id: String(v.id),
          title: v.title,
          options: v.optionValues,
          sku: v.sku ?? undefined,
          price: { amount: (v.salePrice ?? v.price) / 100, currency: "GBP" },
          compareAtPrice: v.salePrice !== null ? { amount: v.price / 100, currency: "GBP" } : undefined,
          inStock: v.stock - v.reserved > 0,
        }));
      if (!vs.length) return null;
      const imgs = images.filter((i) => i.productId === p.id);
      const tags: ProductTag[] = [...(p.newArrival ? (["new"] as const) : []), ...(p.featured ? (["featured"] as const) : []), ...(p.bestSeller ? (["bestseller"] as const) : [])];
      return {
        id: String(p.id),
        handle: p.handle,
        title: p.title,
        description: p.description,
        details: p.details,
        department: loc.dept,
        category: loc.cat,
        images: imgs.length ? imgs.map((i, n) => image(i.url, i.alt || (n === 0 ? p.title : `${p.title}, view ${n + 1}`), i.position, 1600, 2000)) : [image(null, p.title)],
        options: p.options.filter((o) => o.values.length > 0),
        variants: vs,
        specs: p.specs,
        badge: vs.some((v) => v.compareAtPrice) ? "Sale" : p.newArrival ? "New" : undefined,
        tags,
        createdAt: (p.publishedAt ?? p.createdAt).toISOString(),
        isPlaceholder: p.isSample,
      };
    })
    .filter((p): p is Product => p !== null);
});

const minPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price.amount));

function matches(p: Product, q: ProductQuery, departments: Department[]) {
  if (q.department && p.department !== q.department) return false;
  if (q.category && p.category !== q.category) return false;
  if (q.tag && !p.tags.includes(q.tag)) return false;
  if (q.excludeHandle && p.handle === q.excludeHandle) return false;
  if (q.inStock && !p.variants.some((v) => v.inStock)) return false;
  if (q.onSale && !p.variants.some((v) => v.compareAtPrice)) return false;
  if (q.minPrice !== undefined && minPrice(p) < q.minPrice) return false;
  if (q.maxPrice !== undefined && minPrice(p) > q.maxPrice) return false;
  if (q.query) {
    const dept = departments.find((d) => d.handle === p.department);
    const cat = dept?.categories.find((c) => c.handle === p.category);
    const hay = [p.title, p.description, dept?.name, cat?.name, ...p.specs.map((s) => s.value)].join(" ").toLowerCase();
    if (!q.query.trim().toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

export const databaseProvider: CommerceProvider = {
  listDepartments: () => loadDepartments(),
  async getDepartment(handle) {
    return (await loadDepartments()).find((d) => d.handle === handle) ?? null;
  },
  async listProducts(query = {}) {
    const [all, departments] = await Promise.all([loadProducts(), loadDepartments()]);
    let items = all.filter((p) => matches(p, query, departments));
    if (query.sort === "newest") items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (query.sort === "price-asc") items = [...items].sort((a, b) => minPrice(a) - minPrice(b));
    else if (query.sort === "price-desc") items = [...items].sort((a, b) => minPrice(b) - minPrice(a));
    else items = [...items].sort((a, b) => Number(b.tags.includes("featured")) - Number(a.tags.includes("featured")));
    return query.limit ? items.slice(0, query.limit) : items;
  },
  async getProduct(handle) {
    return (await loadProducts()).find((p) => p.handle === handle) ?? null;
  },
};
