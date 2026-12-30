import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPence } from "@/lib/money";
import { addressDetails, addressLines, fulfilmentLabel, isCollection } from "@/lib/address";
import { Badge, Card, FULFIL_TONE, PageHeader, PAYMENT_LABEL, PAYMENT_TONE, Stat, fmtDate } from "@/components/admin/ui";
import { CustomerNoteForm, CustomerStatusForm } from "./customer-forms";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("customers");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, id));
  if (!c) notFound();
  const [orders, notes, reviews] = await Promise.all([
    db.select().from(schema.orders).where(eq(schema.orders.customerId, id)).orderBy(desc(schema.orders.createdAt)),
    db.select({ n: schema.customerNotes, admin: schema.admins.name }).from(schema.customerNotes).leftJoin(schema.admins, eq(schema.admins.id, schema.customerNotes.adminId)).where(eq(schema.customerNotes.customerId, id)).orderBy(desc(schema.customerNotes.createdAt)),
    db.select({ r: schema.reviews, product: schema.products.title }).from(schema.reviews).innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId)).where(eq(schema.reviews.email, c.email)).orderBy(desc(schema.reviews.createdAt)),
  ]);
  const paid = orders.filter((o) => ["paid", "partially_refunded", "refunded"].includes(o.paymentStatus));
  const spent = paid.filter((o) => o.paymentStatus !== "refunded").reduce((n, o) => n + o.total, 0);
  const firstPaid = paid.at(-1)?.paidAt, lastPaid = paid[0]?.paidAt;
  const frequency = paid.length >= 2 && firstPaid && lastPaid ? Math.round((lastPaid.getTime() - firstPaid.getTime()) / 86400000 / (paid.length - 1)) : null;
  const addresses = [...new Map(orders.map((o) => [JSON.stringify(o.shippingAddress), o.shippingAddress])).values()];
  return (
    <div className="space-y-5">
      <PageHeader title={c.name} back={{ href: "/admin/customers", label: "Customers" }} description={<span className="flex flex-wrap items-center gap-2"><a href={`mailto:${c.email}`} className="text-gold-deep underline">{c.email}</a>{c.phone && <span>· {c.phone}</span>}{c.status === "blocked" && <Badge tone="red">Blocked</Badge>}{paid.length >= 2 && <Badge tone="gold">Repeat customer</Badge>}</span>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Paid orders" value={paid.length} />
        <Stat label="Total spent" value={formatPence(spent)} />
        <Stat label="Average order" value={paid.length ? formatPence(Math.round(spent / paid.length)) : "—"} />
        <Stat label="Orders every" value={frequency !== null ? `${frequency} days` : "—"} sub="Average gap between orders" />
        <Stat label="Customer since" value={fmtDate(c.createdAt)} />
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Purchase history" className="xl:col-span-2" pad={false}>
          {orders.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">No orders.</p> : (
            <div className="overflow-x-auto">
              <table className="adm-table"><thead><tr><th>Order</th><th>Date</th><th className="text-right">Total</th><th>Payment</th><th>Fulfilment</th></tr></thead>
                <tbody>{orders.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link></td><td className="text-neutral-600">{fmtDate(o.createdAt, true)}</td><td className="text-right tabular-nums">{formatPence(o.total, o.currency)}</td><td><Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge></td><td><Badge tone={FULFIL_TONE[o.fulfilmentStatus]}>{fulfilmentLabel(o.fulfilmentStatus, isCollection(o.shippingAddress))}</Badge></td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Card>
        <div className="space-y-5">
          <Card title="Delivery addresses">
            <ul className="grid gap-3 text-[13.5px]">
              {addresses.map((a, i) => <li key={i} className="leading-relaxed">{isCollection(a) && <span className="block text-[12px] font-semibold uppercase tracking-[0.05em] text-neutral-500">Bus stop collection</span>}{addressLines(a).map((l, j) => <span key={j} className="block">{l}</span>)}{addressDetails(a).filter((d) => d.label === "Nearest bus stop").map((d) => <span key={d.label} className="block text-neutral-600">{d.label}: {d.value}</span>)}</li>)}
              {!addresses.length && <li className="text-neutral-500">None yet.</li>}
            </ul>
          </Card>
          <Card title="Internal notes">
            <CustomerNoteForm customerId={c.id} />
            <ul className="mt-4 grid gap-3 border-t border-adm-line pt-4">
              {notes.map(({ n, admin }) => <li key={n.id} className="text-[13.5px]"><p className="whitespace-pre-line">{n.body}</p><p className="mt-0.5 text-[12px] text-neutral-500">{admin ?? "—"} · {fmtDate(n.createdAt, true)}</p></li>)}
              {!notes.length && <li className="text-[13px] text-neutral-500">No notes yet.</li>}
            </ul>
          </Card>
          {reviews.length > 0 && <Card title="Reviews"><ul className="grid gap-2 text-[13.5px]">{reviews.map(({ r, product }) => <li key={r.id}>{"★".repeat(r.rating)} · {product} <Badge tone={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "amber"}>{r.status}</Badge></li>)}</ul></Card>}
          <Card title="Account"><CustomerStatusForm customerId={c.id} status={c.status} /></Card>
        </div>
      </div>
    </div>
  );
}
