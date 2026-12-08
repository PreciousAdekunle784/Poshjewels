import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPence } from "@/lib/money";
import { Badge, Card, Notice, PageHeader, PAYMENT_LABEL, PAYMENT_TONE, fmtDate } from "@/components/admin/ui";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Payment" };

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("payments");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [row] = await db.select({ p: schema.payments, o: schema.orders, by: schema.admins.name }).from(schema.payments).innerJoin(schema.orders, eq(schema.orders.id, schema.payments.orderId)).leftJoin(schema.admins, eq(schema.admins.id, schema.payments.recordedBy)).where(eq(schema.payments.id, id));
  if (!row) notFound();
  const { p, o, by } = row;
  const refunds = await db.select({ r: schema.refunds, admin: schema.admins.name }).from(schema.refunds).leftJoin(schema.admins, eq(schema.admins.id, schema.refunds.adminId)).where(eq(schema.refunds.paymentId, id)).orderBy(desc(schema.refunds.createdAt));
  const money = (n: number) => formatPence(n, p.currency);
  const data = (p.providerData ?? {}) as Record<string, unknown>;
  const rows: [string, React.ReactNode][] = [
    ["Our reference (tx_ref)", <span key="r" className="font-mono">{p.txRef}</span>],
    ["Provider transaction ID", p.providerTransactionId ? <span className="font-mono">{p.providerTransactionId}</span> : "—"],
    ["Provider", <span key="pv" className="capitalize">{p.provider} {p.environment === "test" && <Badge tone="amber">test mode</Badge>}</span>],
    ["Method", p.method ?? "—"],
    ["Amount due", money(p.amount)],
    ["Amount charged", p.amountCharged !== null ? money(p.amountCharged) : "—"],
    ["Created", fmtDate(p.createdAt, true)],
    ["Verified", p.verifiedAt ? fmtDate(p.verifiedAt, true) : "Not verified"],
    ...(p.provider === "manual" ? ([["Recorded by", by ?? "—"], ["Bank reference", String(data.reference ?? "—")], ["Note", String(data.note ?? "—")]] as [string, React.ReactNode][]) : []),
    ...(data.card ? ([["Card", `${(data.card as { type?: string }).type ?? ""} •••• ${(data.card as { last_4digits?: string }).last_4digits ?? ""}`]] as [string, React.ReactNode][]) : []),
    ...(p.failureReason ? ([["Failure reason", p.failureReason]] as [string, React.ReactNode][]) : []),
  ];
  return (
    <div className="space-y-5">
      <PageHeader title={`Payment ${p.txRef}`} back={{ href: "/admin/payments", label: "Payments" }} description={<span className="flex items-center gap-2"><Badge tone={PAYMENT_TONE[p.status]}>{PAYMENT_LABEL[p.status]}</Badge> for order <Link href={`/admin/orders/${o.id}`} className="text-gold-deep underline">{o.number}</Link></span>} />
      {p.discrepancy && <Notice tone="bad">Discrepancy: {p.discrepancy}</Notice>}
      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Transaction" className="xl:col-span-2">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {rows.map(([k, v]) => <div key={k}><dt className="text-[12px] uppercase tracking-[0.05em] text-neutral-500">{k}</dt><dd className="mt-0.5 text-[14px]">{v}</dd></div>)}
          </dl>
        </Card>
        <div className="space-y-5">
          <Card title="Customer">
            <p className="font-medium"><Link href={`/admin/customers/${o.customerId}`} className="hover:underline">{o.name}</Link></p>
            <p className="text-[13.5px] text-neutral-600">{o.email}</p>
            <p className="text-[13.5px] text-neutral-600">{o.phone}</p>
          </Card>
          {p.provider === "flutterwave" && <Card title="Provider check"><p className="mb-3 text-[13px] text-neutral-600">Ask Flutterwave for the current status of this transaction. Safe to repeat: a payment is only ever recorded once.</p><VerifyForm paymentId={p.id} /></Card>}
          {p.status === "successful" && <Card title="Refunds"><p className="text-[13px] text-neutral-600">Refunds are issued from the order page.</p><Link href={`/admin/orders/${o.id}`} className="adm-btn adm-btn-secondary mt-3 w-full">Open order</Link></Card>}
        </div>
      </div>
      <Card title="Refund history" pad={false}>
        {refunds.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">No refunds on this payment.</p> : (
          <table className="adm-table"><thead><tr><th>Date</th><th>Amount</th><th>Reason</th><th>Status</th><th>Provider refund ID</th><th>By</th></tr></thead>
            <tbody>{refunds.map(({ r, admin }) => <tr key={r.id}><td>{fmtDate(r.createdAt, true)}</td><td className="tabular-nums">{money(r.amount)}</td><td>{r.reason}</td><td><Badge tone={r.status === "completed" ? "violet" : r.status === "failed" ? "red" : "amber"}>{r.status}</Badge></td><td className="font-mono text-[12px]">{r.providerRefundId ?? "—"}</td><td>{admin ?? "—"}</td></tr>)}</tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
