import type { Metadata } from "next";
import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { orderFilters } from "@/lib/server/order-filters";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { releaseExpired } from "@/lib/server/inventory";
import { formatPence } from "@/lib/money";
import { fulfilmentLabel, isCollection } from "@/lib/address";
import { Badge, Card, EmptyState, FULFIL_LABEL, FULFIL_TONE, PageHeader, Pagination, PAYMENT_LABEL, PAYMENT_TONE, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Orders" };
const PER = 30;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin("orders");
  await releaseExpired();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = orderFilters(sp);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ o: schema.orders, items: sql<string>`(select string_agg(oi.quantity || '× ' || oi.title, ', ') from order_items oi where oi.order_id = ${sql.raw('"orders"."id"')})` })
      .from(schema.orders)
      .where(where)
      .orderBy(desc(schema.orders.createdAt))
      .limit(PER)
      .offset((page - 1) * PER),
    db.select({ total: sql<number>`count(*)::int` }).from(schema.orders).where(where),
  ]);
  const params = { q: sp.q, payment: sp.payment, fulfilment: sp.fulfilment, from: sp.from, to: sp.to, unpaid: sp.unpaid };
  const exportQs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-5">
      <PageHeader title="Orders" description="Every order placed on the website appears here automatically." actions={<a href={`/api/admin/exports/orders?${exportQs}`} className="adm-btn adm-btn-secondary">Export CSV</a>} />
      <Card pad={false}>
        <form action="/admin/orders" className="grid gap-2 border-b border-adm-line p-4 md:grid-cols-[1fr_auto_auto_auto_auto_auto]">
          <input name="q" defaultValue={sp.q} placeholder="Order number, name, email or phone" className="adm-input" aria-label="Search orders" />
          <select name="payment" defaultValue={sp.payment ?? ""} className="adm-input" aria-label="Payment status">
            <option value="">Any payment</option>
            {Object.entries(PAYMENT_LABEL).filter(([k]) => k !== "successful" && k !== "cancelled").map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select name="fulfilment" defaultValue={sp.fulfilment ?? ""} className="adm-input" aria-label="Fulfilment status">
            <option value="">Any fulfilment</option>
            <option value="open">To fulfil (paid)</option>
            {Object.entries(FULFIL_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <input type="date" name="from" defaultValue={sp.from} className="adm-input" aria-label="From date" />
          <input type="date" name="to" defaultValue={sp.to} className="adm-input" aria-label="To date" />
          <button className="adm-btn adm-btn-secondary">Filter</button>
          <label className="flex items-center gap-2 text-[12.5px] text-neutral-600 md:col-span-6">
            <input type="checkbox" name="unpaid" value="1" defaultChecked={sp.unpaid === "1"} className="h-4 w-4 accent-[#16130f]" /> Include abandoned and failed checkouts
          </label>
        </form>
        {rows.length === 0 ? (
          <EmptyState title={total === 0 && !sp.q ? "No orders yet" : "No orders match"}>{total === 0 && !sp.q ? "When customers check out on the website, their orders appear here." : "Try a different search or filter."}</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="adm-table min-w-[1000px]">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Products</th><th className="text-right">Total</th><th>Payment</th><th>Fulfilment</th><th>Delivery</th></tr></thead>
              <tbody>
                {rows.map(({ o, items }) => (
                  <tr key={o.id}>
                    <td><Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link></td>
                    <td><span className="block">{o.name}</span><span className="text-[12px] text-neutral-500">{o.email}</span></td>
                    <td className="whitespace-nowrap text-neutral-600">{fmtDate(o.createdAt, true)}</td>
                    <td className="max-w-[240px] truncate text-neutral-600" title={items}>{items}</td>
                    <td className="text-right tabular-nums">{formatPence(o.total, o.currency)}</td>
                    <td><Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge></td>
                    <td><Badge tone={FULFIL_TONE[o.fulfilmentStatus]}>{fulfilmentLabel(o.fulfilmentStatus, isCollection(o.shippingAddress))}</Badge></td>
                    <td className="text-neutral-600">{o.deliveryMethod}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} params={params} basePath="/admin/orders" />
      </Card>
    </div>
  );
}
