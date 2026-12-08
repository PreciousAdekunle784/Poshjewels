import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPence } from "@/lib/money";
import { Badge, Card, Notice, PageHeader, PAYMENT_LABEL, PAYMENT_TONE, fmtDate } from "@/components/admin/ui";
import { CouponForm } from "@/components/admin/coupon-form";
import { couponPickers } from "../data";
import { DeleteCoupon } from "./delete-coupon";

export const metadata: Metadata = { title: "Coupon" };
const local = (d: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default async function CouponPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin("coupons");
  const id = Number((await params).id);
  const [c] = Number.isInteger(id) ? await db.select().from(schema.coupons).where(eq(schema.coupons.id, id)) : [];
  if (!c) notFound();
  const uses = await db.select({ r: schema.couponRedemptions, o: schema.orders }).from(schema.couponRedemptions).innerJoin(schema.orders, eq(schema.orders.id, schema.couponRedemptions.orderId)).where(eq(schema.couponRedemptions.couponId, id)).orderBy(desc(schema.couponRedemptions.createdAt)).limit(100);
  return (
    <div className="space-y-5">
      <PageHeader title={c.code} back={{ href: "/admin/coupons", label: "Coupons" }} actions={<DeleteCoupon id={c.id} />} />
      {(await searchParams).created && <Notice tone="good">Coupon created. Customers can use it at checkout now{c.startsAt && c.startsAt > new Date() ? ` (from ${fmtDate(c.startsAt, true)})` : ""}.</Notice>}
      <CouponForm coupon={{ ...c, startsAt: local(c.startsAt), endsAt: local(c.endsAt) }} {...await couponPickers()} />
      <Card title="Orders using this code" pad={false}>
        {uses.length === 0 ? <p className="p-5 text-[13.5px] text-neutral-500">Not used yet.</p> : (
          <table className="adm-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th className="text-right">Discount</th><th className="text-right">Order total</th><th>Payment</th><th>Use</th></tr></thead>
            <tbody>{uses.map(({ r, o }) => <tr key={r.id}><td><Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link></td><td>{o.email}</td><td className="text-neutral-600">{fmtDate(r.createdAt, true)}</td><td className="text-right tabular-nums">{formatPence(r.discount)}</td><td className="text-right tabular-nums">{formatPence(o.total)}</td><td><Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABEL[o.paymentStatus]}</Badge></td><td><Badge tone={r.status === "used" ? "green" : r.status === "reserved" ? "amber" : "gray"}>{r.status === "reserved" ? "in checkout" : r.status}</Badge></td></tr>)}</tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
