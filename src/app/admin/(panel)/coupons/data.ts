import "server-only";
import { asc, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { categoryTree } from "@/lib/server/admin-data";

export async function couponPickers() {
  const [products, tree] = await Promise.all([db.select({ id: schema.products.id, title: schema.products.title }).from(schema.products).where(ne(schema.products.status, "archived")).orderBy(asc(schema.products.title)), categoryTree()]);
  return { products, categories: tree.flatMap((d) => d.children.map((c) => ({ id: c.id, name: c.name, dept: d.name }))) };
}
