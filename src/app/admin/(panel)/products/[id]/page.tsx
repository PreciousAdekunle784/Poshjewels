import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { categoryTree } from "@/lib/server/admin-data";
import { formatPence } from "@/lib/money";
import { Badge, Card, Notice, PageHeader } from "@/components/admin/ui";
import { ProductEditor } from "@/components/admin/product-editor";
import { ProductActions } from "./product-actions";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; duplicated?: string }> }) {
  await requireAdmin("products");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [p] = await db.select().from(schema.products).where(eq(schema.products.id, id));
  if (!p) notFound();
  const sp = await searchParams;
  const [tree, variants, images, [perf], [reviews]] = await Promise.all([
    categoryTree(),
    db.select().from(schema.productVariants).where(and(eq(schema.productVariants.productId, id), eq(schema.productVariants.active, true))).orderBy(asc(schema.productVariants.sortOrder), asc(schema.productVariants.id)),
    db.select().from(schema.productImages).where(eq(schema.productImages.productId, id)).orderBy(asc(schema.productImages.sortOrder)),
    db
      .select({ units: sql<number>`coalesce(sum(${schema.orderItems.quantity}),0)::int`, revenue: sql<number>`coalesce(sum(${schema.orderItems.lineTotal}),0)::int`, orders: sql<number>`count(distinct ${schema.orderItems.orderId})::int`, last: sql<string | null>`max(${schema.orders.paidAt})` })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
      .where(and(eq(schema.orderItems.productId, id), inArray(schema.orders.paymentStatus, ["paid", "partially_refunded"]))),
    db.select({ n: sql<number>`count(*)::int`, avg: sql<number | null>`avg(${schema.reviews.rating})` }).from(schema.reviews).where(and(eq(schema.reviews.productId, id), eq(schema.reviews.status, "approved"))),
  ]);
  const inactive = await db.select({ n: sql<number>`count(*)::int` }).from(schema.productVariants).where(and(eq(schema.productVariants.productId, id), eq(schema.productVariants.active, false)));

  return (
    <div className="space-y-5">
      <PageHeader
        title={p.title}
        back={{ href: "/admin/products", label: "Products" }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={p.status === "published" ? "green" : p.status === "draft" ? "gray" : "violet"}>{p.status}</Badge>
            {p.isSample && <Badge tone="amber">Sample product</Badge>}
            {p.status === "published" && (
              <Link href={`/products/${p.handle}`} target="_blank" className="text-gold-deep underline">
                View on website ↗
              </Link>
            )}
          </span>
        }
        actions={<ProductActions id={p.id} status={p.status} />}
      />
      {sp.created && <Notice tone="good">Product created.{p.status === "published" ? " It's live on the website." : " It's a draft: publish it when you're ready."}</Notice>}
      {sp.duplicated && <Notice tone="good">Copy created as a draft, with stock at 0 and SKUs cleared. Review and publish when ready.</Notice>}
      {inactive[0].n > 0 && <Notice tone="info">{inactive[0].n} discontinued variant(s) are hidden here because they appear in past orders.</Notice>}

      <Card title="Product performance">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            ["Units sold", String(perf.units)],
            ["Revenue", formatPence(perf.revenue)],
            ["Paid orders", String(perf.orders)],
            ["Last sold", perf.last ? new Date(perf.last).toLocaleDateString("en-GB") : "—"],
            ["Reviews", reviews.n ? `${Number(reviews.avg).toFixed(1)} ★ (${reviews.n})` : "None yet"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12px] uppercase tracking-[0.05em] text-neutral-500">{k}</dt>
              <dd className="mt-1 text-[18px] font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <ProductEditor
        categories={tree.map((d) => ({ id: d.id, name: d.name, children: d.children.map((c) => ({ id: c.id, name: c.name })) }))}
        initial={{
          id: p.id,
          title: p.title,
          handle: p.handle,
          description: p.description,
          details: p.details,
          specs: p.specs,
          categoryId: p.categoryId,
          status: p.status,
          featured: p.featured,
          newArrival: p.newArrival,
          bestSeller: p.bestSeller,
          options: p.options,
          images: images.map((i) => ({ url: i.url, alt: i.alt, position: i.position })),
          variants: variants.map((v) => ({ id: v.id, optionValues: v.optionValues, sku: v.sku, price: v.price, salePrice: v.salePrice, stock: v.stock, lowStockThreshold: v.lowStockThreshold, active: v.active, reserved: v.reserved })),
        }}
      />
    </div>
  );
}
