import { NextResponse, type NextRequest } from "next/server";
import { addressDetails } from "@/lib/address";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { csv } from "@/lib/server/admin-data";
import { orderFilters } from "@/lib/server/order-filters";
import { audit } from "@/lib/server/audit";
import { resolveRange, revenueSeries, bestSellers } from "@/lib/server/analytics";

/** CSV exports: orders, customers, coupons, report. Each requires the matching permission and is audit-logged. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const perm = kind === "orders" ? "orders" : kind === "customers" ? "customers" : kind === "coupons" ? "coupons" : kind === "report" ? "reports" : null;
  if (!perm) return NextResponse.json({ error: "Unknown export" }, { status: 404 });
  let admin;
  try {
    admin = await authorize(perm);
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? e.message : "Not authorised" }, { status: 401 });
  }
  let body = "";
  const p = (n: number | null | undefined) => (n === null || n === undefined ? "" : (n / 100).toFixed(2));
  if (kind === "orders") {
    const rows = await db
      .select({ o: schema.orders, items: sql<string>`(select string_agg(oi.quantity || ' x ' || oi.title || coalesce(' (' || oi.variant_title || ')', ''), '; ') from order_items oi where oi.order_id = ${sql.raw('"orders"."id"')})`, ref: sql<string | null>`(select tx_ref from payments p where p.order_id = ${sql.raw('"orders"."id"')} and p.status = 'successful' limit 1)` })
      .from(schema.orders)
      .where(orderFilters(sp))
      .orderBy(desc(schema.orders.createdAt))
      .limit(10000);
    body = csv([
      ["Order", "Date", "Customer", "Email", "Phone", "Items", "Subtotal", "Discount", "Coupon", "Delivery fee", "Total", "Currency", "Payment status", "Payment reference", "Fulfilment", "Delivery method", "Address", "City", "State", "Postcode", "Country", "Nearest bus stop / collection details", "Tracking"],
      ...rows.map(({ o, items, ref }) => [o.number, o.createdAt.toISOString(), o.name, o.email, o.phone, items, p(o.subtotal), p(o.discount), o.couponCode, p(o.deliveryFee), p(o.total), o.currency, o.paymentStatus, ref, o.fulfilmentStatus, o.deliveryMethod, [o.shippingAddress.line1, o.shippingAddress.line2].filter(Boolean).join(", "), o.shippingAddress.city, o.shippingAddress.state, o.shippingAddress.postcode, o.shippingAddress.country, addressDetails(o.shippingAddress).map((d) => `${d.label}: ${d.value}`).join("; "), o.trackingNumber]),
    ]);
  } else if (kind === "customers") {
    const rows = await db
      .select({ c: schema.customers, orders: sql<number>`count(${schema.orders.id}) filter (where ${schema.orders.paymentStatus} in ('paid','partially_refunded','refunded'))::int`, spent: sql<number>`coalesce(sum(${schema.orders.total}) filter (where ${schema.orders.paymentStatus} in ('paid','partially_refunded')),0)::int`, last: sql<string | null>`max(${schema.orders.paidAt})` })
      .from(schema.customers)
      .leftJoin(schema.orders, eq(schema.orders.customerId, schema.customers.id))
      .groupBy(schema.customers.id)
      .orderBy(desc(schema.customers.createdAt));
    body = csv([["Name", "Email", "Phone", "First seen", "Paid orders", "Total spent", "Last purchase", "Status"], ...rows.map((r) => [r.c.name, r.c.email, r.c.phone, r.c.createdAt.toISOString(), r.orders, p(r.spent), r.last ? new Date(r.last).toISOString() : "", r.c.status])]);
  } else if (kind === "coupons") {
    const rows = await db.select({ c: schema.coupons, uses: sql<number>`(select count(*) from coupon_redemptions r where r.coupon_id = ${sql.raw('"coupons"."id"')} and r.status = 'used')::int`, discount: sql<number>`coalesce((select sum(discount) from coupon_redemptions r where r.coupon_id = ${sql.raw('"coupons"."id"')} and r.status = 'used'),0)::int` }).from(schema.coupons);
    body = csv([["Code", "Type", "Value", "Active", "Starts", "Ends", "Uses", "Total discount"], ...rows.map((r) => [r.c.code, r.c.type, r.c.type === "percent" ? `${r.c.value}%` : p(r.c.value), r.c.active ? "yes" : "no", r.c.startsAt?.toISOString(), r.c.endsAt?.toISOString(), r.uses, p(r.discount)])]);
  } else {
    const range = resolveRange(sp.range, sp.from, sp.to);
    const [series, best] = await Promise.all([revenueSeries(range), bestSellers(range, 100)]);
    body = csv([["Period", "Net revenue", "Paid orders"], ...series.map((s) => [s.key.replace("T00", ""), p(s.revenue), s.orders]), [], ["Product", "Units sold", "Revenue"], ...best.map((b) => [b.title, b.units, p(b.revenue)])]);
  }
  await audit(admin.id, "export", `Exported ${kind} CSV`, { type: "export", id: kind });
  return new NextResponse(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="posh-jewels-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
