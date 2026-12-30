import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { flowFor } from "@/lib/server/orders";
import { addressDetails, addressLines, fulfilmentLabel, isCollection } from "@/lib/address";
import { getSetting } from "@/lib/server/settings";
import { formatPence } from "@/lib/money";
import { Badge, Card, FULFIL_TONE, Notice, PageHeader, PAYMENT_LABEL, PAYMENT_TONE, fmtDate } from "@/components/admin/ui";
import { ManualPaymentForm, NoteForm, RefundForm, StatusForm } from "./order-forms";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("orders");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id));
  if (!o) notFound();
  const [items, events, payments, refunds, emails, [{ n: customerOrders }], inventory] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)).orderBy(asc(schema.orderItems.id)),
    db.select({ e: schema.orderEvents, admin: schema.admins.name }).from(schema.orderEvents).leftJoin(schema.admins, eq(schema.admins.id, schema.orderEvents.adminId)).where(eq(schema.orderEvents.orderId, id)).orderBy(desc(schema.orderEvents.createdAt)),
    db.select().from(schema.payments).where(eq(schema.payments.orderId, id)).orderBy(desc(schema.payments.createdAt)),
    db.select().from(schema.refunds).where(eq(schema.refunds.orderId, id)).orderBy(desc(schema.refunds.createdAt)),
    db.select().from(schema.emailLog).where(eq(schema.emailLog.orderId, id)).orderBy(desc(schema.emailLog.createdAt)),
    db.select({ n: count() }).from(schema.orders).where(and(eq(schema.orders.customerId, o.customerId), inArray(schema.orders.paymentStatus, ["paid", "partially_refunded", "refunded"]))),
    getSetting("inventory"),
  ]);
  const money = (n: number) => formatPence(n, o.currency);
  const paid = o.paymentStatus === "paid" || o.paymentStatus === "partially_refunded";
  const success = payments.find((p) => p.status === "successful");
  const refunded = refunds.filter((r) => r.status !== "failed").reduce((n, r) => n + r.amount, 0);
  const refundable = success ? (success.amountCharged ?? success.amount) - refunded : 0;
  const a = o.shippingAddress;
  const conflict = o.stockState === "conflict";
  const discrepancy = payments.find((p) => p.discrepancy && p.status !== "successful");

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Order ${o.number}`}
        back={{ href: "/admin/orders", label: "Orders" }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge>
            <Badge tone={FULFIL_TONE[o.fulfilmentStatus]}>{fulfilmentLabel(o.fulfilmentStatus, isCollection(a))}</Badge>
            <span>Placed {fmtDate(o.createdAt, true)}</span>
          </span>
        }
        actions={<a href={`/admin/invoice/${o.id}`} target="_blank" className="adm-btn adm-btn-secondary">Print invoice</a>}
      />
      {conflict && <Notice tone="bad">This order was paid after its stock hold expired and some items were no longer in stock. Restock those items or refund the customer. See the timeline.</Notice>}
      {discrepancy && <Notice tone="bad">Payment discrepancy: {discrepancy.discrepancy}. Don&rsquo;t fulfil until it&rsquo;s resolved.</Notice>}
      {o.paymentStatus === "pending" && <Notice tone="warn">Awaiting payment. Stock is held until {o.reservedUntil ? fmtDate(o.reservedUntil, true) : "the checkout expires"}. Don&rsquo;t dispatch unpaid orders.</Notice>}

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card title="Items" pad={false}>
            <div className="overflow-x-auto">
              <table className="adm-table">
                <thead><tr><th>Product</th><th>SKU</th><th className="text-right">Price</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.id}>
                      <td>{i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-medium hover:underline">{i.title}</Link> : i.title}{i.variantTitle && <span className="text-neutral-500"> · {i.variantTitle}</span>}</td>
                      <td className="font-mono text-[12.5px] text-neutral-600">{i.sku ?? "—"}</td>
                      <td className="text-right tabular-nums">{money(i.unitPrice)}</td>
                      <td className="text-right tabular-nums">{i.quantity}</td>
                      <td className="text-right tabular-nums">{money(i.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="grid gap-1.5 border-t border-adm-line px-5 py-4 text-[13.5px]">
              <div className="flex justify-between"><dt className="text-neutral-600">Subtotal</dt><dd className="tabular-nums">{money(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-600">Discount{o.couponCode ? ` (${o.couponCode})` : ""}</dt><dd className="tabular-nums">{o.discount ? `−${money(o.discount)}` : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-600">Delivery fee ({o.deliveryMethod})</dt><dd className="tabular-nums">{o.deliveryFee ? money(o.deliveryFee) : "Free"}</dd></div>
              <div className="flex justify-between border-t border-adm-line pt-2 text-[15px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(o.total)}</dd></div>
              {refunded > 0 && <div className="flex justify-between text-violet-800"><dt>Refunded</dt><dd className="tabular-nums">−{money(refunded)}</dd></div>}
            </dl>
          </Card>

          <Card title="Payment" pad={false}>
            {payments.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">No payment attempts.</p> : (
              <div className="overflow-x-auto">
                <table className="adm-table">
                  <thead><tr><th>Reference</th><th>Provider</th><th>Method</th><th className="text-right">Amount</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td><Link href={`/admin/payments/${p.id}`} className="font-mono text-[12.5px] hover:underline">{p.txRef}</Link>{p.providerTransactionId && <span className="block font-mono text-[11.5px] text-neutral-500">Provider ID {p.providerTransactionId}</span>}</td>
                        <td className="capitalize">{p.provider}{p.environment === "test" && <span className="ml-1"><Badge tone="amber">test</Badge></span>}</td>
                        <td className="text-neutral-600">{p.method ?? "—"}</td>
                        <td className="text-right tabular-nums">{formatPence(p.amount, p.currency)}</td>
                        <td><Badge tone={PAYMENT_TONE[p.status]}>{PAYMENT_LABEL[p.status]}</Badge>{p.failureReason && <span className="block text-[11.5px] text-neutral-500">{p.failureReason}</span>}</td>
                        <td className="whitespace-nowrap text-neutral-600">{fmtDate(p.verifiedAt ?? p.createdAt, true)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {refunds.length > 0 && (
              <div className="border-t border-adm-line px-5 py-4">
                <p className="mb-2 text-[13px] font-semibold">Refunds</p>
                <ul className="grid gap-1.5 text-[13px]">
                  {refunds.map((r) => <li key={r.id} className="flex justify-between gap-3"><span>{fmtDate(r.createdAt, true)} · {r.reason}</span><span className="tabular-nums">{money(r.amount)} <Badge tone={r.status === "completed" ? "violet" : r.status === "failed" ? "red" : "amber"}>{r.status}</Badge></span></li>)}
                </ul>
              </div>
            )}
          </Card>

          <Card title="Timeline">
            <ol className="relative space-y-4 border-l border-adm-line pl-5">
              {events.map(({ e, admin: by }) => (
                <li key={e.id} className="relative">
                  <span className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ${e.type === "note" ? "bg-neutral-400" : e.type.includes("fail") || e.type.includes("conflict") || e.type.includes("discrep") ? "bg-red-600" : e.type === "paid" ? "bg-emerald-600" : "bg-gold"}`} />
                  <p className="text-[13.5px]">{e.message}</p>
                  <p className="text-[12px] text-neutral-500">{fmtDate(e.createdAt, true)}{by ? ` · ${by}` : ""}</p>
                </li>
              ))}
            </ol>
            <div className="mt-5 border-t border-adm-line pt-4"><NoteForm orderId={o.id} /></div>
          </Card>

          <Card title="Emails sent to the customer" pad={false}>
            {emails.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">No emails for this order.</p> : (
              <ul className="divide-y divide-adm-line text-[13px]">
                {emails.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-2.5"><span className="min-w-0 truncate">{m.subject} <span className="text-neutral-500">→ {m.to}</span></span><span className="flex shrink-0 items-center gap-2"><Badge tone={m.status === "sent" ? "green" : m.status === "failed" ? "red" : "gray"}>{m.status === "not_configured" ? "not sent: email not set up" : m.status}</Badge><span className="text-neutral-500">{fmtDate(m.createdAt, true)}</span></span></li>)}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Fulfilment">
            <StatusForm orderId={o.id} collection={isCollection(a)} next={flowFor(a)[o.fulfilmentStatus] ?? []} paid={paid} refunded={o.paymentStatus === "refunded"} carrier={o.carrier ?? ""} tracking={o.trackingNumber ?? ""} trackingUrl={o.trackingUrl ?? ""} />
            {o.trackingNumber && <p className="mt-4 border-t border-adm-line pt-3 text-[13px]">Tracking: {o.carrier} {o.trackingUrl ? <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline">{o.trackingNumber}</a> : o.trackingNumber}</p>}
          </Card>

          <Card title="Customer">
            <p className="text-[14px] font-medium"><Link href={`/admin/customers/${o.customerId}`} className="hover:underline">{o.name}</Link></p>
            <p className="text-[13.5px]"><a href={`mailto:${o.email}`} className="text-gold-deep hover:underline">{o.email}</a></p>
            {o.phone && <p className="text-[13.5px]"><a href={`tel:${o.phone}`} className="hover:underline">{o.phone}</a></p>}
            <p className="mt-2 text-[12.5px] text-neutral-500">{customerOrders > 1 ? `Repeat customer · ${customerOrders} paid orders` : "First paid order"}</p>
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.05em] text-neutral-500">{isCollection(a) ? "Collecting from bus stop" : "Delivery address"}</p>
            <address className="mt-1 text-[13.5px] not-italic leading-relaxed">
              {addressLines(a).map((l, i) => <span key={i} className="block">{l}</span>)}
            </address>
            {addressDetails(a).map((d) => <p key={d.label} className="mt-1.5 text-[13px]"><span className="text-neutral-500">{d.label}:</span> {d.value}</p>)}
            <p className="mt-3 text-[13px]"><span className="text-neutral-500">Delivery:</span> {o.deliveryMethod}{o.deliveryEstimate ? ` (${o.deliveryEstimate})` : ""}</p>
            {o.customerNote && <p className="mt-3 rounded-lg bg-[#fbf3d9] px-3 py-2 text-[13px]"><span className="font-medium">Customer note:</span> {o.customerNote}</p>}
          </Card>

          {paid && refundable > 0 && can(admin.role, "payments.refund") && (
            <Card title="Refund">
              <RefundForm orderId={o.id} max={(refundable / 100).toFixed(2)} defaultRestock={inventory.restockOnRefund} canRestock={o.stockState === "committed"} />
            </Card>
          )}
          {["pending", "failed", "expired"].includes(o.paymentStatus) && o.fulfilmentStatus !== "cancelled" && can(admin.role, "payments.reconcile") && (
            <Card title="Record a manual payment">
              <ManualPaymentForm orderId={o.id} total={(o.total / 100).toFixed(2)} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
