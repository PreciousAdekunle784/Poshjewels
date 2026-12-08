import type { Metadata } from "next";
import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPence } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Discounts & Coupons" };

export default async function CouponsPage() {
  await requireAdmin("coupons");
  const rows = await db
    .select({ c: schema.coupons, uses: sql<number>`(select count(*) from coupon_redemptions r where r.coupon_id = ${sql.raw('"coupons"."id"')} and r.status = 'used')::int`, held: sql<number>`(select count(*) from coupon_redemptions r where r.coupon_id = ${sql.raw('"coupons"."id"')} and r.status = 'reserved')::int`, discount: sql<number>`coalesce((select sum(discount) from coupon_redemptions r where r.coupon_id = ${sql.raw('"coupons"."id"')} and r.status = 'used'),0)::int`, revenue: sql<number>`coalesce((select sum(o.total) from coupon_redemptions r join orders o on o.id = r.order_id where r.coupon_id = ${sql.raw('"coupons"."id"')} and r.status = 'used'),0)::int` })
    .from(schema.coupons)
    .orderBy(desc(schema.coupons.createdAt));
  const now = new Date();
  const state = (c: typeof schema.coupons.$inferSelect, uses: number) => (!c.active ? ["Inactive", "gray"] : c.endsAt && c.endsAt < now ? ["Expired", "gray"] : c.startsAt && c.startsAt > now ? ["Scheduled", "blue"] : c.usageLimit !== null && uses >= c.usageLimit ? ["Used up", "gray"] : ["Active", "green"]) as [string, "gray" | "blue" | "green"];
  return (
    <div className="space-y-5">
      <PageHeader title="Discounts & Coupons" description="Codes customers can apply at checkout. Expired codes stop working automatically." actions={<><a href="/api/admin/exports/coupons" className="adm-btn adm-btn-secondary">Export CSV</a><Link href="/admin/coupons/new" className="adm-btn adm-btn-primary">+ Create coupon</Link></>} />
      <Card pad={false}>
        {rows.length === 0 ? <EmptyState title="No coupons yet" action={<Link href="/admin/coupons/new" className="adm-btn adm-btn-primary">Create a coupon</Link>}>Create a code for a promotion, a launch or a loyal customer.</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="adm-table min-w-[900px]">
              <thead><tr><th>Code</th><th>Discount</th><th>Valid</th><th className="text-right">Uses</th><th className="text-right">Discount given</th><th className="text-right">Order revenue</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map(({ c, uses, held, discount, revenue }) => {
                  const [label, tone] = state(c, uses);
                  return (
                    <tr key={c.id}>
                      <td><Link href={`/admin/coupons/${c.id}`} className="font-mono font-medium hover:underline">{c.code}</Link>{c.description && <span className="block text-[12px] text-neutral-500">{c.description}</span>}</td>
                      <td>{c.type === "percent" ? `${c.value}% off` : `${formatPence(c.value)} off`}{c.minOrder ? <span className="block text-[12px] text-neutral-500">min. {formatPence(c.minOrder)}</span> : null}</td>
                      <td className="text-[12.5px] text-neutral-600">{c.startsAt ? fmtDate(c.startsAt) : "Now"} – {c.endsAt ? fmtDate(c.endsAt) : "no expiry"}</td>
                      <td className="text-right tabular-nums">{uses}{c.usageLimit ? ` / ${c.usageLimit}` : ""}{held ? <span className="block text-[11.5px] text-neutral-500">+{held} in checkout</span> : null}</td>
                      <td className="text-right tabular-nums">{formatPence(discount)}</td>
                      <td className="text-right tabular-nums">{formatPence(revenue)}</td>
                      <td><Badge tone={tone}>{label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
