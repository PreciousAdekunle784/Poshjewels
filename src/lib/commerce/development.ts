import type { CommerceProvider, Product, ProductQuery } from "./types";
import { DEPARTMENTS, PRODUCTS } from "./dev-data";

const minPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price.amount));

function matches(p: Product, q: ProductQuery) {
  if (q.department && p.department !== q.department) return false;
  if (q.category && p.category !== q.category) return false;
  if (q.tag && !p.tags.includes(q.tag)) return false;
  if (q.excludeHandle && p.handle === q.excludeHandle) return false;
  if (q.inStock && !p.variants.some((v) => v.inStock)) return false;
  if (q.onSale && !p.variants.some((v) => v.compareAtPrice)) return false;
  if (q.minPrice !== undefined && minPrice(p) < q.minPrice) return false;
  if (q.maxPrice !== undefined && minPrice(p) > q.maxPrice) return false;
  if (q.query) {
    const term = q.query.trim().toLowerCase();
    const dept = DEPARTMENTS.find((d) => d.handle === p.department);
    const cat = dept?.categories.find((c) => c.handle === p.category);
    const haystack = [p.title, p.description, dept?.name, cat?.name, ...p.specs.map((x) => x.value)].join(" ").toLowerCase();
    if (!term.split(/\s+/).every((word) => haystack.includes(word))) return false;
  }
  return true;
}

/** Serves the sample catalogue. Swap for the Medusa provider without touching any component. */
export const developmentProvider: CommerceProvider = {
  async listDepartments() {
    return DEPARTMENTS;
  },
  async getDepartment(handle) {
    return DEPARTMENTS.find((d) => d.handle === handle) ?? null;
  },
  async listProducts(query = {}) {
    let items = PRODUCTS.filter((p) => matches(p, query));
    switch (query.sort) {
      case "newest":
        items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case "price-asc":
        items = [...items].sort((a, b) => minPrice(a) - minPrice(b));
        break;
      case "price-desc":
        items = [...items].sort((a, b) => minPrice(b) - minPrice(a));
        break;
    }
    return query.limit ? items.slice(0, query.limit) : items;
  },
  async getProduct(handle) {
    return PRODUCTS.find((p) => p.handle === handle) ?? null;
  },
};
