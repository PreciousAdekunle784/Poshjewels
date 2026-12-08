import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, ilike, isNotNull, or, sql, sum, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { paymentMode } from "@/lib/server/payments";
import { formatPence } from "@/lib/money";
import { Badge, Card, EmptyState, Notice, PageHeader, Pagination, PAYMENT_LABEL, PAYMENT_TONE, Stat, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Payments" };
const PER = 30;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin("payments");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const conds: SQL[] = [];
  if (sp.status && ["pending", "successful", "failed", "cancelled"].includes(sp.status)) conds.push(eq(schema.payments.status, sp.status as "pending"));
  if (sp.status === "refunded") conds.push(sql`exists (select 1 from refunds r where r.payment_id = ${sql.raw('"payments"."id"')})`);
  if (sp.discrepancy) conds.push(isNotNull(schema.payments.discrepancy));
  if (sp.q) conds.push(or(ilike(schema.payments.txRef, `%${sp.q}%`), ilike(schema.payments.providerTransactionId, `%${sp.q}%`), ilike(schema.orders.number, `%${sp.q}%`), ilike(schema.orders.email, `%${sp.q}%`))!);
  const where = conds.length ? and(...conds) : undefined;
  const [rows, [{ total }], totals] = await Promise.all([
    db
      .select({ p: schema.payments, number: schema.orders.number, name: schema.orders.name, email: schema.orders.email, refunded: sql<number>`coalesce((select sum(amount) from refunds r where r.payment_id = ${sql.raw('"payments"."id"')} and r.status <> 'failed'),0)::int` })
      .from(schema.payments)
      .innerJoin(schema.orders, eq(schema.orders.id, schema.payments.orderId))
      .where(where)
      .orderBy(desc(schema.payments.createdAt))
      .limit(PER)
      .offset((page - 1) * PER),
    db.select({ total: sql<number>`count(*)::int` }).from(schema.payments).innerJoin(schema.orders, eq(schema.orders.id, schema.payments.orderId)).where(where),
    Promise.all([
      db.select({ v: sum(schema.payments.amount), n: sql<number>`count(*)::int` }).from(schema.payments).where(eq(schema.payments.status, "successful")),
      db.select({ v: sum(schema.refunds.amount) }).from(schema.refunds).where(eq(schema.refunds.status, "completed")),
      db.select({ n: sql<number>`count(*)::int` }).from(schema.payments).where(eq(schema.payments.status, "failed")),
      db.select({ n: sql<number>`count(*)::int` }).from(schema.payments).where(eq(schema.payments.status, "pending")),
    ]),
  ]);
  const [[ok], [ref], [failed], [pending]] = totals;
  const mode = paymentMode();
  const tabs = [["", "All"], ["successful", "Successful"], ["pending", "Pending"], ["failed", "Failed"], ["refunded", "Refunded"]] as const;
  return (
    <div className="space-y-5">
      <PageHeader title="Payments" description="Every payment attempt, verified on the server with the payment provider. Revenue counts verified successful payments minus refunds." />
      {mode !== "flutterwave" && <Notice tone="warn">{mode === "sandbox" ? "Test sandbox mode: payments here are test transactions, not real money." : "Flutterwave isn't connected yet."} <Link href="/admin/settings/payments" className="font-medium underline">Payment settings</Link></Notice>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected (all time)" value={formatPence(Number(ok.v ?? 0))} sub={`${ok.n} successful payments`} tone="good" />
        <Stat label="Refunded" value={formatPence(Number(ref.v ?? 0))} />
        <Stat label="Failed" value={failed.n} tone={failed.n ? "bad" : "default"} href="/admin/payments?status=failed" />
        <Stat label="Pending" value={pending.n} sub="Customers paying now, or abandoned" href="/admin/payments?status=pending" />
      </div>
      <Card pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-adm-line p-4">
          <nav className="flex flex-wrap gap-1" aria-label="Status">
            {tabs.map(([k, l]) => <Link key={k} href={`/admin/payments${k ? `?status=${k}` : ""}`} aria-current={(sp.status ?? "") === k ? "page" : undefined} className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${(sp.status ?? "") === k && !sp.discrepancy ? "bg-[#16130f] text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>{l}</Link>)}
            <Link href="/admin/payments?discrepancy=1" className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${sp.discrepancy ? "bg-red-700 text-white" : "text-red-700 hover:bg-red-50"}`}>Discrepancies</Link>
          </nav>
          <form action="/admin/payments" className="flex gap-2">
            <input name="q" defaultValue={sp.q} placeholder="Reference, order or email" className="adm-input w-60" aria-label="Search payments" />
            <button className="adm-btn adm-btn-secondary">Search</button>
          </form>
        </div>
        {rows.length === 0 ? <EmptyState title="No payments to show">Payments appear here as soon as customers check out.</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="adm-table min-w-[960px]">
              <thead><tr><th>Reference</th><th>Order</th><th>Customer</th><th>Method</th><th className="text-right">Amount</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {rows.map(({ p, number, name, email, refunded }) => (
                  <tr key={p.id}>
                    <td><Link href={`/admin/payments/${p.id}`} className="font-mono text-[12.5px] hover:underline">{p.txRef}</Link>{p.discrepancy && <span className="mt-0.5 block"><Badge tone="red">Discrepancy</Badge></span>}</td>
                    <td><Link href={`/admin/orders/${p.orderId}`} className="hover:underline">{number}</Link></td>
                    <td><span className="block">{name}</span><span className="text-[12px] text-neutral-500">{email}</span></td>
                    <td className="capitalize text-neutral-600">{p.provider}{p.method ? ` · ${p.method}` : ""}{p.environment === "test" && <span className="ml-1"><Badge tone="amber">test</Badge></span>}</td>
                    <td className="text-right tabular-nums">{formatPence(p.amount, p.currency)}{refunded > 0 && <span className="block text-[12px] text-violet-800">−{formatPence(refunded, p.currency)} refunded</span>}</td>
                    <td><Badge tone={PAYMENT_TONE[p.status]}>{PAYMENT_LABEL[p.status]}</Badge></td>
                    <td className="whitespace-nowrap text-neutral-600">{fmtDate(p.verifiedAt ?? p.createdAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} params={{ status: sp.status, q: sp.q, discrepancy: sp.discrepancy }} basePath="/admin/payments" />
      </Card>
    </div>
  );
}
