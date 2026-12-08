import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, ilike, ne, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { releaseExpired } from "@/lib/server/inventory";
import { Badge, Card, EmptyState, PageHeader, Pagination, Stat, fmtDate } from "@/components/admin/ui";
import { AdjustStock, ThresholdForm } from "./stock-forms";

export const metadata: Metadata = { title: "Inventory" };
const PER = 40;
const REASON: Record<string, string> = { initial: "Initial stock", manual_increase: "Added", manual_decrease: "Removed", manual_set: "Count set", sale: "Sold", cancel_restock: "Restocked (cancelled)", refund_restock: "Restocked (refund)", variant_removed: "Variant removed" };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin("inventory");
  await releaseExpired();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const avail = sql`${schema.productVariants.stock} - ${schema.productVariants.reserved}`;
  const conds: SQL[] = [eq(schema.productVariants.active, true), ne(schema.products.status, "archived")];
  if (sp.filter === "low") conds.push(sql`${avail} <= ${schema.productVariants.lowStockThreshold}`);
  if (sp.filter === "out") conds.push(sql`${avail} <= 0`);
  if (sp.filter === "held") conds.push(sql`${schema.productVariants.reserved} > 0`);
  if (sp.q) conds.push(or(ilike(schema.products.title, `%${sp.q}%`), ilike(schema.productVariants.sku, `%${sp.q}%`))!);
  const where = and(...conds);
  const [rows, [{ total }], [totals], movements] = await Promise.all([
    db
      .select({ v: schema.productVariants, title: schema.products.title, productId: schema.products.id, status: schema.products.status })
      .from(schema.productVariants)
      .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
      .where(where)
      .orderBy(sql`${avail} - ${schema.productVariants.lowStockThreshold}`, schema.products.title)
      .limit(PER)
      .offset((page - 1) * PER),
    db.select({ total: sql<number>`count(*)::int` }).from(schema.productVariants).innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId)).where(where),
    db
      .select({
        units: sql<number>`coalesce(sum(${schema.productVariants.stock}),0)::int`,
        held: sql<number>`coalesce(sum(${schema.productVariants.reserved}),0)::int`,
        out: sql<number>`count(*) filter (where ${avail} <= 0)::int`,
        low: sql<number>`count(*) filter (where ${avail} > 0 and ${avail} <= ${schema.productVariants.lowStockThreshold})::int`,
        value: sql<number>`coalesce(sum(${schema.productVariants.stock} * coalesce(${schema.productVariants.salePrice}, ${schema.productVariants.price})),0)::bigint`,
      })
      .from(schema.productVariants)
      .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
      .where(and(eq(schema.productVariants.active, true), eq(schema.products.status, "published"))),
    db
      .select({ m: schema.stockMovements, title: schema.products.title, variant: schema.productVariants.title, admin: schema.admins.name, order: schema.orders.number })
      .from(schema.stockMovements)
      .leftJoin(schema.products, eq(schema.products.id, schema.stockMovements.productId))
      .leftJoin(schema.productVariants, eq(schema.productVariants.id, schema.stockMovements.variantId))
      .leftJoin(schema.admins, eq(schema.admins.id, schema.stockMovements.adminId))
      .leftJoin(schema.orders, eq(schema.orders.id, schema.stockMovements.orderId))
      .where(sp.variant ? eq(schema.stockMovements.variantId, Number(sp.variant)) : undefined)
      .orderBy(desc(schema.stockMovements.createdAt))
      .limit(30),
  ]);
  const tabs = [["", "All"], ["low", "Low stock"], ["out", "Out of stock"], ["held", "Held in checkout"]] as const;
  return (
    <div className="space-y-5">
      <PageHeader title="Inventory" description="Stock for every variant. “Held” is stock reserved by customers who are paying right now; it's released automatically if they don't complete payment." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Units on hand" value={totals.units} sub="Published products" />
        <Stat label="Held in checkout" value={totals.held} sub="Reserved, awaiting payment" />
        <Stat label="Low stock" value={totals.low} tone={totals.low ? "warn" : "default"} href="/admin/inventory?filter=low" />
        <Stat label="Out of stock" value={totals.out} tone={totals.out ? "bad" : "default"} href="/admin/inventory?filter=out" />
      </div>
      <Card pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-adm-line p-4">
          <nav className="flex flex-wrap gap-1" aria-label="Filter">
            {tabs.map(([k, l]) => (
              <Link key={k} href={`/admin/inventory${k ? `?filter=${k}` : ""}`} aria-current={(sp.filter ?? "") === k ? "page" : undefined} className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${(sp.filter ?? "") === k ? "bg-[#16130f] text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>{l}</Link>
            ))}
          </nav>
          <form action="/admin/inventory" className="flex gap-2">
            {sp.filter && <input type="hidden" name="filter" value={sp.filter} />}
            <input name="q" defaultValue={sp.q} placeholder="Search product or SKU" className="adm-input w-56" aria-label="Search" />
            <button className="adm-btn adm-btn-secondary">Search</button>
          </form>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Nothing to show">{sp.filter ? "No variants match this filter." : "Add products to start tracking stock."}</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="adm-table min-w-[860px]">
              <thead><tr><th>Product</th><th>SKU</th><th className="text-right">On hand</th><th className="text-right">Held</th><th className="text-right">Available</th><th>Low-stock at</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map(({ v, title, productId, status }) => {
                  const available = v.stock - v.reserved;
                  return (
                    <tr key={v.id}>
                      <td>
                        <Link href={`/admin/products/${productId}`} className="font-medium hover:underline">{title}</Link>
                        {v.title !== "Default" && <span className="text-neutral-500"> · {v.title}</span>}
                        {status !== "published" && <span className="ml-2"><Badge>{status}</Badge></span>}
                      </td>
                      <td className="font-mono text-[12.5px] text-neutral-600">{v.sku ?? "—"}</td>
                      <td className="text-right tabular-nums">{v.stock}</td>
                      <td className="text-right tabular-nums text-neutral-600">{v.reserved || "—"}</td>
                      <td className="text-right font-semibold tabular-nums">{available}</td>
                      <td><ThresholdForm variantId={v.id} value={v.lowStockThreshold} /></td>
                      <td>{available <= 0 ? <Badge tone="red">Out of stock</Badge> : available <= v.lowStockThreshold ? <Badge tone="amber">Low</Badge> : <Badge tone="green">In stock</Badge>}</td>
                      <td className="text-right">
                        <span className="flex items-center justify-end gap-2">
                          <Link href={`/admin/inventory?variant=${v.id}#history`} className="text-[12.5px] text-gold-deep hover:underline">History</Link>
                          <AdjustStock variantId={v.id} label={`${title}${v.title !== "Default" ? ` · ${v.title}` : ""}`} />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} params={{ filter: sp.filter, q: sp.q }} basePath="/admin/inventory" />
      </Card>

      <Card title={sp.variant ? "Stock history for this variant" : "Recent stock movements"} pad={false} actions={sp.variant ? <Link href="/admin/inventory#history" className="text-[13px] text-gold-deep hover:underline">Show all</Link> : null}>
        <div id="history" className="overflow-x-auto">
          {movements.length === 0 ? (
            <p className="p-5 text-[13.5px] text-neutral-500">No stock movements yet.</p>
          ) : (
            <table className="adm-table min-w-[760px]">
              <thead><tr><th>When</th><th>Product</th><th>Change</th><th className="text-right">Stock after</th><th>Reason</th><th>By</th></tr></thead>
              <tbody>
                {movements.map(({ m, title, variant, admin, order }) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap text-neutral-600">{fmtDate(m.createdAt, true)}</td>
                    <td>{title ?? "Deleted product"}{variant && variant !== "Default" ? <span className="text-neutral-500"> · {variant}</span> : null}</td>
                    <td className={`font-semibold tabular-nums ${m.change > 0 ? "text-emerald-700" : m.change < 0 ? "text-red-700" : ""}`}>{m.change > 0 ? `+${m.change}` : m.change}</td>
                    <td className="text-right tabular-nums">{m.stockAfter}</td>
                    <td>{REASON[m.reason] ?? m.reason}{m.note ? <span className="text-neutral-500"> · {m.note}</span> : null}{order ? <> · <Link href={`/admin/orders?q=${order}`} className="text-gold-deep hover:underline">{order}</Link></> : null}</td>
                    <td className="text-neutral-600">{admin ?? (m.reason === "sale" ? "Checkout" : "System")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
