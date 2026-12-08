import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { bestSellers, paymentCounts, pctChange, previousRange, resolveRange, revenueSeries, revenueTotals, type RangeKey } from "@/lib/server/analytics";
import { formatPence } from "@/lib/money";
import { Card, PageHeader, Stat } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { RangePicker } from "@/components/admin/range-picker";

export const metadata: Metadata = { title: "Reports & Analytics" };
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 1000) / 10}%`);
const Delta = ({ v }: { v: number | null }) => (v === null ? <span className="text-neutral-500">no earlier data</span> : <span className={v >= 0 ? "text-emerald-700" : "text-red-700"}>{v >= 0 ? "▲" : "▼"} {Math.abs(Math.round(v * 100))}% vs previous period</span>);

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const range = resolveRange(sp.range ?? "30d", sp.from, sp.to);
  const prev = previousRange(range);
  const paidInRange = and(inArray(schema.orders.paymentStatus, ["paid", "partially_refunded", "refunded"]), gte(schema.orders.paidAt, range.from), lt(schema.orders.paidAt, range.to));
  const [t, before, series, pay, best, customers, coupons, departments, slow, refundCount] = await Promise.all([
    revenueTotals(range),
    revenueTotals(prev),
    revenueSeries(range),
    paymentCounts(range),
    bestSellers(range, 10),
    // Customer acquisition and repeat purchases among orders paid in range
    db.execute<{ new_customers: number; returning_orders: number; orders: number }>(sql`
      select
        count(distinct o.customer_id) filter (where not exists (select 1 from orders p where p.customer_id = o.customer_id and p.payment_status in ('paid','partially_refunded','refunded') and p.paid_at < ${range.from.toISOString()}::timestamptz))::int as new_customers,
        count(*) filter (where exists (select 1 from orders p where p.customer_id = o.customer_id and p.payment_status in ('paid','partially_refunded','refunded') and p.paid_at < o.paid_at))::int as returning_orders,
        count(*)::int as orders
      from orders o where o.payment_status in ('paid','partially_refunded','refunded') and o.paid_at >= ${range.from.toISOString()}::timestamptz and o.paid_at < ${range.to.toISOString()}::timestamptz`),
    db
      .select({ code: schema.coupons.code, uses: sql<number>`count(*)::int`, discount: sql<number>`sum(${schema.couponRedemptions.discount})::int`, revenue: sql<number>`sum(${schema.orders.total})::int` })
      .from(schema.couponRedemptions)
      .innerJoin(schema.coupons, eq(schema.coupons.id, schema.couponRedemptions.couponId))
      .innerJoin(schema.orders, eq(schema.orders.id, schema.couponRedemptions.orderId))
      .where(and(eq(schema.couponRedemptions.status, "used"), paidInRange))
      .groupBy(schema.coupons.code)
      .orderBy(sql`sum(${schema.orders.total}) desc`),
    db.execute<{ name: string; units: number; revenue: number; on_hand: number }>(sql`
      select d.name,
        coalesce((select sum(oi.quantity) from order_items oi join orders o on o.id = oi.order_id join products p on p.id = oi.product_id join categories c on c.id = p.category_id
          where c.parent_id = d.id and o.payment_status in ('paid','partially_refunded','refunded') and o.paid_at >= ${range.from.toISOString()}::timestamptz and o.paid_at < ${range.to.toISOString()}::timestamptz), 0)::int as units,
        coalesce((select sum(oi.line_total) from order_items oi join orders o on o.id = oi.order_id join products p on p.id = oi.product_id join categories c on c.id = p.category_id
          where c.parent_id = d.id and o.payment_status in ('paid','partially_refunded','refunded') and o.paid_at >= ${range.from.toISOString()}::timestamptz and o.paid_at < ${range.to.toISOString()}::timestamptz), 0)::int as revenue,
        coalesce((select sum(v.stock) from product_variants v join products p on p.id = v.product_id join categories c on c.id = p.category_id where c.parent_id = d.id and p.status = 'published' and v.active), 0)::int as on_hand
      from categories d where d.parent_id is null order by d.sort_order`),
    db.execute<{ id: number; title: string; on_hand: number; value: number; units: number; created_at: string }>(sql`
      select p.id, p.title, p.created_at,
        coalesce(sum(v.stock), 0)::int as on_hand,
        coalesce(sum(v.stock * coalesce(v.sale_price, v.price)), 0)::bigint as value,
        coalesce((select sum(oi.quantity) from order_items oi join orders o on o.id = oi.order_id where oi.product_id = p.id and o.payment_status in ('paid','partially_refunded','refunded') and o.paid_at >= ${range.from.toISOString()}::timestamptz and o.paid_at < ${range.to.toISOString()}::timestamptz), 0)::int as units
      from products p join product_variants v on v.product_id = p.id and v.active
      where p.status = 'published' and p.created_at < ${range.from.toISOString()}::timestamptz
      group by p.id having coalesce(sum(v.stock), 0) > 0
      order by units asc, value desc limit 10`),
    db.select({ n: sql<number>`count(distinct ${schema.refunds.orderId})::int` }).from(schema.refunds).where(and(gte(schema.refunds.createdAt, range.from), lt(schema.refunds.createdAt, range.to))),
  ]);
  const c = customers.rows[0] ?? { new_customers: 0, returning_orders: 0, orders: 0 };
  const exportQs = new URLSearchParams(Object.entries({ range: range.key, from: sp.from, to: sp.to }).filter(([, v]) => v) as [string, string][]).toString();
  const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
  return (
    <div className="space-y-5">
      <PageHeader title="Reports & Analytics" description={`${range.label}: ${day(range.from)} – ${day(new Date(range.to.getTime() - 1))}. Calculated from verified payments and real orders.`} actions={<a href={`/api/admin/exports/report?${exportQs}`} className="adm-btn adm-btn-secondary">Export CSV</a>} />
      <RangePicker basePath="/admin/reports" current={range.key as RangeKey} keys={["today", "yesterday", "7d", "30d", "this_month", "last_month"]} custom from={sp.from} to={sp.to} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total sales" value={formatPence(t.gross)} sub={<Delta v={pctChange(t.gross, before.gross)} />} />
        <Stat label="Net revenue" value={formatPence(t.net)} sub={`after ${formatPence(t.refunds)} refunds`} />
        <Stat label="Orders" value={t.orders} sub={<Delta v={pctChange(t.orders, before.orders)} />} />
        <Stat label="Average order value" value={formatPence(t.aov)} sub={<Delta v={pctChange(t.aov, before.aov)} />} />
        <Stat label="New customers" value={c.new_customers} sub="First paid order in this period" />
        <Stat label="Repeat purchases" value={c.returning_orders} sub={c.orders ? `${pct(c.returning_orders / c.orders)} of orders from returning customers` : "—"} tone="good" />
        <Stat label="Payment success rate" value={pct(pay.successRate)} sub={`${pay.successful} successful · ${pay.failed} failed · ${pay.cancelled} abandoned`} tone={pay.successRate !== null && pay.successRate < 0.6 ? "warn" : "default"} />
        <Stat label="Refund rate" value={pct(t.orders ? refundCount[0].n / t.orders : null)} sub={`${refundCount[0].n} order(s) refunded`} />
      </div>

      <Card title="Revenue trend"><RevenueChart data={series} bucket={range.bucket} /></Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Best-selling products" pad={false}>
          {best.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">No sales in this period.</p> : (
            <table className="adm-table"><thead><tr><th>Product</th><th className="text-right">Units</th><th className="text-right">Revenue</th><th className="text-right">Share</th></tr></thead>
              <tbody>{best.map((b) => <tr key={`${b.productId}-${b.title}`}><td>{b.productId ? <Link href={`/admin/products/${b.productId}`} className="hover:underline">{b.title}</Link> : b.title}</td><td className="text-right tabular-nums">{b.units}</td><td className="text-right tabular-nums">{formatPence(b.revenue)}</td><td className="text-right tabular-nums text-neutral-600">{t.gross ? pct(b.revenue / t.gross) : "—"}</td></tr>)}</tbody>
            </table>
          )}
        </Card>
        <Card title="Slow-moving products" pad={false} actions={<span className="text-[12px] text-neutral-500">In stock, fewest sales this period</span>}>
          {slow.rows.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">Nothing to flag.</p> : (
            <table className="adm-table"><thead><tr><th>Product</th><th className="text-right">Sold</th><th className="text-right">On hand</th><th className="text-right">Stock value</th></tr></thead>
              <tbody>{slow.rows.map((s) => <tr key={s.id}><td><Link href={`/admin/products/${s.id}`} className="hover:underline">{s.title}</Link></td><td className="text-right tabular-nums">{s.units}</td><td className="text-right tabular-nums">{s.on_hand}</td><td className="text-right tabular-nums">{formatPence(Number(s.value))}</td></tr>)}</tbody>
            </table>
          )}
        </Card>
        <Card title="Inventory performance by department" pad={false}>
          <table className="adm-table"><thead><tr><th>Department</th><th className="text-right">Units sold</th><th className="text-right">Revenue</th><th className="text-right">On hand</th><th className="text-right">Sell-through</th></tr></thead>
            <tbody>{departments.rows.map((d) => <tr key={d.name}><td>{d.name}</td><td className="text-right tabular-nums">{d.units}</td><td className="text-right tabular-nums">{formatPence(d.revenue)}</td><td className="text-right tabular-nums">{d.on_hand}</td><td className="text-right tabular-nums">{d.units + d.on_hand ? pct(d.units / (d.units + d.on_hand)) : "—"}</td></tr>)}</tbody>
          </table>
          <p className="border-t border-adm-line px-5 py-3 text-[12px] text-neutral-500">Sell-through = units sold ÷ (units sold + units on hand). Higher means stock is turning over quickly.</p>
        </Card>
        <Card title="Coupon performance" pad={false}>
          {coupons.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">No coupons used on paid orders in this period.</p> : (
            <table className="adm-table"><thead><tr><th>Code</th><th className="text-right">Orders</th><th className="text-right">Discount given</th><th className="text-right">Order revenue</th><th className="text-right">Return per £1</th></tr></thead>
              <tbody>{coupons.map((k) => <tr key={k.code}><td className="font-mono">{k.code}</td><td className="text-right tabular-nums">{k.uses}</td><td className="text-right tabular-nums">{formatPence(k.discount)}</td><td className="text-right tabular-nums">{formatPence(k.revenue)}</td><td className="text-right tabular-nums">{k.discount ? `£${(k.revenue / k.discount).toFixed(2)}` : "—"}</td></tr>)}</tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
