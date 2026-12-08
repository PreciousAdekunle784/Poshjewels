import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { categoryTree } from "@/lib/server/admin-data";
import { formatPence } from "@/lib/money";
import { Card, EmptyState, Notice, PageHeader, Pagination, fmtDate } from "@/components/admin/ui";
import { ProductListClient } from "@/components/admin/product-list-client";
import { SamplesBanner } from "./samples-banner";

export const metadata: Metadata = { title: "Products" };
const PER = 25;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin("products");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const tree = await categoryTree();
  const conds: SQL[] = [];
  if (sp.q) conds.push(or(ilike(schema.products.title, `%${sp.q}%`), ilike(schema.products.handle, `%${sp.q}%`), sql`exists (select 1 from product_variants pv where pv.product_id = ${sql.raw('"products"."id"')} and pv.sku ilike ${"%" + sp.q + "%"})`)!);
  if (sp.category) {
    const id = Number(sp.category);
    const dept = tree.find((d) => d.id === id);
    conds.push(dept ? inArray(schema.products.categoryId, dept.children.map((c) => c.id).concat(-1)) : eq(schema.products.categoryId, id));
  }
  if (sp.status && ["draft", "published", "archived"].includes(sp.status)) conds.push(eq(schema.products.status, sp.status as "draft"));
  const availSql = sql<number>`coalesce((select sum(greatest(pv.stock - pv.reserved, 0)) from product_variants pv where pv.product_id = ${sql.raw('"products"."id"')} and pv.active), 0)::int`;
  if (sp.availability === "in") conds.push(sql`${availSql} > 0`);
  if (sp.availability === "out") conds.push(sql`${availSql} <= 0`);
  if (sp.samples === "1") conds.push(eq(schema.products.isSample, true));
  const where = conds.length ? and(...conds) : undefined;
  const minPrice = sql<number>`(select min(coalesce(pv.sale_price, pv.price)) from product_variants pv where pv.product_id = ${sql.raw('"products"."id"')} and pv.active)`;
  const order = sp.sort === "price-asc" ? asc(minPrice) : sp.sort === "price-desc" ? desc(minPrice) : sp.sort === "oldest" ? asc(schema.products.createdAt) : sp.sort === "name" ? asc(schema.products.title) : desc(schema.products.createdAt);

  const [rows, [{ total }], [{ samples }]] = await Promise.all([
    db
      .select({
        p: schema.products,
        category: schema.categories.name,
        available: availSql,
        minPrice,
        variants: sql<number>`(select count(*) from product_variants pv where pv.product_id = ${sql.raw('"products"."id"')} and pv.active)::int`,
        sold: sql<number>`coalesce((select sum(oi.quantity) from order_items oi join orders o on o.id = oi.order_id where oi.product_id = ${sql.raw('"products"."id"')} and o.payment_status in ('paid','partially_refunded')), 0)::int`,
        image: sql<string | null>`(select url from product_images pi where pi.product_id = ${sql.raw('"products"."id"')} order by sort_order limit 1)`,
      })
      .from(schema.products)
      .innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
      .where(where)
      .orderBy(order)
      .limit(PER)
      .offset((page - 1) * PER),
    db.select({ total: sql<number>`count(*)::int` }).from(schema.products).where(where),
    db.select({ samples: sql<number>`count(*)::int` }).from(schema.products).where(eq(schema.products.isSample, true)),
  ]);

  const params = { q: sp.q, category: sp.category, status: sp.status, availability: sp.availability, sort: sp.sort, samples: sp.samples };
  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        description={`${total} product${total === 1 ? "" : "s"}. Published products are live on the website immediately.`}
        actions={
          <>
            <Link href="/admin/products/categories" className="adm-btn adm-btn-secondary">Categories</Link>
            <Link href="/admin/products/new" className="adm-btn adm-btn-primary">+ Add product</Link>
          </>
        }
      />
      {samples > 0 && <SamplesBanner count={samples} />}
      {sp.deleted && <Notice tone="good">{sp.deleted}</Notice>}
      <Card pad={false}>
        <form className="flex flex-wrap items-end gap-2 border-b border-adm-line p-4" action="/admin/products">
          <div className="min-w-[200px] flex-1">
            <label className="sr-only" htmlFor="pq">Search</label>
            <input id="pq" name="q" defaultValue={sp.q} placeholder="Search name, handle or SKU" className="adm-input" />
          </div>
          <select name="category" defaultValue={sp.category ?? ""} className="adm-input w-auto" aria-label="Category">
            <option value="">All categories</option>
            {tree.map((d) => (
              <optgroup key={d.id} label={d.name}>
                <option value={d.id}>All {d.name.toLowerCase()}</option>
                {d.children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </optgroup>
            ))}
          </select>
          <select name="status" defaultValue={sp.status ?? ""} className="adm-input w-auto" aria-label="Status">
            <option value="">Any status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <select name="availability" defaultValue={sp.availability ?? ""} className="adm-input w-auto" aria-label="Availability">
            <option value="">Any availability</option>
            <option value="in">In stock</option>
            <option value="out">Out of stock</option>
          </select>
          <select name="sort" defaultValue={sp.sort ?? ""} className="adm-input w-auto" aria-label="Sort">
            <option value="">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
          <button className="adm-btn adm-btn-secondary">Apply</button>
          {Object.values(params).some(Boolean) && <Link href="/admin/products" className="adm-btn adm-btn-sm text-neutral-600">Clear</Link>}
        </form>
        {rows.length === 0 ? (
          <EmptyState title={total === 0 && !where ? "No products yet" : "No products match"} action={<Link href="/admin/products/new" className="adm-btn adm-btn-primary">Add a product</Link>}>
            {total === 0 && !where ? "Add your first product and it will appear on the website as soon as it's published." : "Try a different search or filter."}
          </EmptyState>
        ) : (
          <ProductListClient
            rows={rows.map((r) => ({
              id: r.p.id,
              title: r.p.title,
              image: r.image,
              category: r.category,
              status: r.p.status,
              isSample: r.p.isSample,
              price: r.minPrice === null ? "—" : formatPence(Number(r.minPrice)),
              available: r.available,
              variants: r.variants,
              sold: r.sold,
              created: fmtDate(r.p.createdAt),
              flags: [r.p.featured && "Featured", r.p.newArrival && "New", r.p.bestSeller && "Best seller"].filter(Boolean) as string[],
            }))}
          />
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} params={params} basePath="/admin/products" />
      </Card>
    </div>
  );
}
