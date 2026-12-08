import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { bestSellers, lowStockVariants, paymentCounts, pctChange, previousRange, resolveRange, revenueSeries, revenueTotals, storeCounts, type RangeKey } from "@/lib/server/analytics";
import { releaseExpired } from "@/lib/server/inventory";
import { formatPence } from "@/lib/money";
import { Badge, Card, EmptyState, FULFIL_LABEL, FULFIL_TONE, Notice, PageHeader, PAYMENT_LABEL, PAYMENT_TONE, Stat, fmtDate } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { RangePicker } from "@/components/admin/range-picker";
import { paymentMode } from "@/lib/server/payments";
import { emailConfigured } from "@/lib/server/email";

export const metadata: Metadata = { title: "Overview" };

const Delta = ({ v }: { v: number | null }) =>
  v === null ? <span className="text-neutral-500">none before</span> : <span className={v >= 0 ? "text-emerald-700" : "text-red-700"}>{v >= 0 ? "▲" : "▼"} {Math.abs(Math.round(v * 100))}%</span>;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string; welcome?: string; denied?: string }> }) {
  const admin = await requireAdmin("overview");
  await releaseExpired();
  const sp = await searchParams;
  const range = resolveRange(sp.range ?? "30d");
  const prev = previousRange(range);
  const [totals, before, series, counts, pay, best, low, recentOrders, recentCustomers, recentPayments, [{ n: ordersAll }]] = await Promise.all([
    revenueTotals(range),
    revenueTotals(prev),
    revenueSeries(range),
    storeCounts(),
    paymentCounts(range),
    bestSellers(range, 6),
    lowStockVariants(6),
    db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt)).limit(7),
    db.select().from(schema.customers).orderBy(desc(schema.customers.createdAt)).limit(6),
    db.select({ p: schema.payments, number: schema.orders.number, name: schema.orders.name }).from(schema.payments).innerJoin(schema.orders, eq(schema.orders.id, schema.payments.orderId)).orderBy(desc(schema.payments.updatedAt)).limit(7),
    db.select({ n: count() }).from(schema.orders).where(and(gte(schema.orders.createdAt, range.from), lt(schema.orders.createdAt, range.to))),
  ]);
  const money = (n: number) => formatPence(n, "GBP");
  const mode = paymentMode();

  return (
    <div className="space-y-6">
      <PageHeader title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${admin.name.split(" ")[0]}`} description={`How the store is doing: ${range.label.toLowerCase()}.`} actions={<RangePicker basePath="/admin/dashboard" current={range.key as RangeKey} keys={["today", "7d", "30d", "12m"]} />} />
      {sp.welcome && <Notice tone="good">Your Super Admin account is ready. Next: set up delivery zones, check your products, and connect payments and email in Settings.</Notice>}
      {sp.denied && <Notice tone="warn">You don&rsquo;t have access to that section.</Notice>}
      {(mode !== "flutterwave" || !emailConfigured()) && (
        <Notice tone="warn">
          {mode === "none" ? "Payments aren't connected, so customers can't check out. " : mode === "sandbox" ? "Payments are in TEST SANDBOX mode: no real money is taken. " : ""}
          {!emailConfigured() ? "Email isn't connected, so customers won't receive order emails. " : ""}
          <Link href="/admin/settings/payments" className="font-medium underline">
            See what&rsquo;s needed
          </Link>
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total revenue" value={money(totals.net)} sub={<><Delta v={pctChange(totals.net, before.net)} /> vs previous period</>} href="/admin/reports" />
        <Stat label="Total orders" value={totals.orders} sub={<>{ordersAll} placed · <Delta v={pctChange(totals.orders, before.orders)} /></>} href="/admin/orders" />
        <Stat label="Pending orders" value={counts.pendingOrders} sub="Paid, awaiting fulfilment" tone={counts.pendingOrders ? "warn" : "default"} href="/admin/orders?fulfilment=open" />
        <Stat label="Completed orders" value={counts.completedOrders} sub="Delivered (all time)" tone="good" href="/admin/orders?fulfilment=delivered" />
        <Stat label="Total customers" value={counts.customers} sub="Everyone who has ordered" href="/admin/customers" />
        <Stat label="Products in stock" value={counts.productsInStock} sub="Published with stock available" href="/admin/products?availability=in" />
        <Stat label="Low stock alerts" value={counts.lowStock} sub="Variants at or below threshold" tone={counts.lowStock ? "warn" : "default"} href="/admin/inventory?filter=low" />
        <Stat label="Failed payments" value={pay.failed} sub={pay.successRate === null ? "No attempts in period" : `${Math.round(pay.successRate * 100)}% success rate`} tone={pay.failed ? "bad" : "default"} href="/admin/payments?status=failed" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Revenue overview" className="xl:col-span-2" actions={<span className="text-[12.5px] text-neutral-500">{range.bucket === "hour" ? "Hourly" : range.bucket === "day" ? "Daily" : range.bucket === "week" ? "Weekly" : "Monthly"}</span>}>
          <RevenueChart data={series} bucket={range.bucket} />
        </Card>
        <Card title="Sales performance" actions={<span className="text-[12.5px] text-neutral-500">vs previous {range.label.toLowerCase().replace("last ", "")}</span>}>
          <dl className="grid gap-4">
            {[
              ["Net revenue", money(totals.net), money(before.net), pctChange(totals.net, before.net)],
              ["Paid orders", String(totals.orders), String(before.orders), pctChange(totals.orders, before.orders)],
              ["Average order value", money(totals.aov), money(before.aov), pctChange(totals.aov, before.aov)],
              ["Refunds", money(totals.refunds), money(before.refunds), pctChange(totals.refunds, before.refunds)],
            ].map(([k, now, was, d]) => (
              <div key={k as string} className="flex items-baseline justify-between gap-3 border-b border-adm-line pb-3 last:border-0">
                <dt className="text-[13px] text-neutral-600">{k}</dt>
                <dd className="text-right">
                  <span className="block text-[16px] font-semibold tabular-nums">{now}</span>
                  <span className="text-[12px] text-neutral-500">
                    was {was} · <Delta v={d as number | null} />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Recent orders" className="xl:col-span-2" pad={false} actions={<Link href="/admin/orders" className="text-[13px] text-gold-deep hover:underline">View all</Link>}>
          {recentOrders.length === 0 ? (
            <EmptyState title="No orders yet">Orders placed on the website appear here automatically.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="adm-table">
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Fulfilment</th></tr></thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td><Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link></td>
                      <td>{o.name}</td>
                      <td className="text-neutral-600">{fmtDate(o.createdAt, true)}</td>
                      <td className="tabular-nums">{formatPence(o.total, o.currency)}</td>
                      <td><Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge></td>
                      <td><Badge tone={FULFIL_TONE[o.fulfilmentStatus]}>{FULFIL_LABEL[o.fulfilmentStatus]}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="Best-selling products" actions={<span className="text-[12.5px] text-neutral-500">{range.label}</span>}>
          {best.length === 0 ? (
            <p className="text-[13.5px] text-neutral-500">No sales in this period yet.</p>
          ) : (
            <ol className="grid gap-3">
              {best.map((b, i) => (
                <li key={`${b.productId}-${b.title}`} className="flex items-center gap-3 text-[13.5px]">
                  <span className="w-5 text-neutral-400 tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{b.productId ? <Link href={`/admin/products/${b.productId}`} className="hover:underline">{b.title}</Link> : b.title}</span>
                  <span className="text-neutral-500 tabular-nums">{b.units} sold</span>
                  <span className="w-20 text-right font-medium tabular-nums">{money(b.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Low-stock notifications" actions={<Link href="/admin/inventory?filter=low" className="text-[13px] text-gold-deep hover:underline">Inventory</Link>}>
          {low.length === 0 ? (
            <p className="text-[13.5px] text-neutral-500">Everything is above its low-stock threshold.</p>
          ) : (
            <ul className="grid gap-2.5">
              {low.map((l) => (
                <li key={l.variantId} className="flex items-center justify-between gap-3 text-[13.5px]">
                  <Link href={`/admin/inventory?q=${encodeURIComponent(l.title)}`} className="min-w-0 truncate hover:underline">
                    {l.title}
                    {l.variant !== "Default" && <span className="text-neutral-500"> · {l.variant}</span>}
                  </Link>
                  <Badge tone={l.stock - l.reserved <= 0 ? "red" : "amber"}>{l.stock - l.reserved <= 0 ? "Out of stock" : `${l.stock - l.reserved} left`}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Latest customers" actions={<Link href="/admin/customers" className="text-[13px] text-gold-deep hover:underline">Customers</Link>}>
          {recentCustomers.length === 0 ? (
            <p className="text-[13.5px] text-neutral-500">Customers appear here after their first order.</p>
          ) : (
            <ul className="grid gap-2.5">
              {recentCustomers.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 text-[13.5px]">
                  <Link href={`/admin/customers/${c.id}`} className="min-w-0 truncate hover:underline">{c.name}</Link>
                  <span className="shrink-0 text-neutral-500">{fmtDate(c.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent payment activity" actions={<Link href="/admin/payments" className="text-[13px] text-gold-deep hover:underline">Payments</Link>}>
          {recentPayments.length === 0 ? (
            <p className="text-[13.5px] text-neutral-500">No payment attempts yet.</p>
          ) : (
            <ul className="grid gap-2.5">
              {recentPayments.map(({ p, number }) => (
                <li key={p.id} className="flex items-center justify-between gap-3 text-[13.5px]">
                  <Link href={`/admin/payments/${p.id}`} className="min-w-0 truncate hover:underline">
                    {number} <span className="text-neutral-500">· {formatPence(p.amount, p.currency)}</span>
                  </Link>
                  <Badge tone={PAYMENT_TONE[p.status]}>{PAYMENT_LABEL[p.status]}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
