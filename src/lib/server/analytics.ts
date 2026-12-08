import "server-only";
import { and, count, desc, eq, gte, inArray, lt, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Business metrics, all calculated from database records.
 * Revenue = verified successful payments (by verification time) − completed refunds (by refund time).
 * "Orders" = orders that were paid (by payment time). Times are bucketed in UK time.
 */
const TZ = "Europe/London";

export type RangeKey = "today" | "yesterday" | "7d" | "30d" | "this_month" | "last_month" | "90d" | "12m" | "custom";
export const RANGE_LABELS: Record<RangeKey, string> = { today: "Today", yesterday: "Yesterday", "7d": "Last 7 days", "30d": "Last 30 days", this_month: "This month", last_month: "Last month", "90d": "Last 90 days", "12m": "Last 12 months", custom: "Custom range" };

export type Range = { key: RangeKey; from: Date; to: Date; bucket: "hour" | "day" | "week" | "month"; label: string };

/** Midnight in UK time for the given date, as a UTC instant. */
function londonMidnight(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const y = Number(parts.find((p) => p.type === "year")!.value), m = Number(parts.find((p) => p.type === "month")!.value), day = Number(parts.find((p) => p.type === "day")!.value);
  const guess = new Date(Date.UTC(y, m - 1, day));
  const offsetH = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(guess));
  return new Date(guess.getTime() - offsetH * 3600000);
}

export function resolveRange(key: string | undefined, fromStr?: string, toStr?: string): Range {
  const now = new Date();
  const today = londonMidnight(now);
  const day = 86400000;
  const k = (key && key in RANGE_LABELS ? key : "30d") as RangeKey;
  let from: Date, to: Date;
  switch (k) {
    case "today": from = today; to = now; break;
    case "yesterday": from = new Date(today.getTime() - day); to = today; break;
    case "7d": from = new Date(today.getTime() - 6 * day); to = now; break;
    case "30d": from = new Date(today.getTime() - 29 * day); to = now; break;
    case "90d": from = new Date(today.getTime() - 89 * day); to = now; break;
    case "12m": from = londonMidnight(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1)); to = now; break;
    case "this_month": from = londonMidnight(new Date(now.getFullYear(), now.getMonth(), 1, 12)); to = now; break;
    case "last_month": from = londonMidnight(new Date(now.getFullYear(), now.getMonth() - 1, 1, 12)); to = londonMidnight(new Date(now.getFullYear(), now.getMonth(), 1, 12)); break;
    case "custom": {
      const f = fromStr ? new Date(fromStr + "T12:00:00Z") : new Date(now.getTime() - 29 * day);
      const t = toStr ? new Date(toStr + "T12:00:00Z") : now;
      from = londonMidnight(f);
      to = new Date(londonMidnight(t).getTime() + day);
      if (to <= from) to = new Date(from.getTime() + day);
      break;
    }
  }
  const span = to.getTime() - from.getTime();
  const bucket = span <= 2 * day ? "hour" : span <= 62 * day ? "day" : span <= 200 * day ? "week" : "month";
  return { key: k, from, to, bucket, label: RANGE_LABELS[k] };
}

export const previousRange = (r: Range): Range => ({ ...r, from: new Date(r.from.getTime() - (r.to.getTime() - r.from.getTime())), to: r.from });

const paid = inArray(schema.orders.paymentStatus, ["paid", "partially_refunded", "refunded"]);

export async function revenueTotals(r: Range) {
  const [[gross], [refunded], [orders]] = await Promise.all([
    db.select({ v: sum(schema.payments.amount) }).from(schema.payments).where(and(eq(schema.payments.status, "successful"), gte(schema.payments.verifiedAt, r.from), lt(schema.payments.verifiedAt, r.to))),
    db.select({ v: sum(schema.refunds.amount) }).from(schema.refunds).where(and(eq(schema.refunds.status, "completed"), gte(schema.refunds.createdAt, r.from), lt(schema.refunds.createdAt, r.to))),
    db.select({ n: count() }).from(schema.orders).where(and(paid, gte(schema.orders.paidAt, r.from), lt(schema.orders.paidAt, r.to))),
  ]);
  const g = Number(gross.v ?? 0), ref = Number(refunded.v ?? 0);
  return { gross: g, refunds: ref, net: g - ref, orders: orders.n, aov: orders.n ? Math.round(g / orders.n) : 0 };
}

/** Revenue and paid-order counts per bucket, with every bucket present (zeros included). */
export async function revenueSeries(r: Range) {
  const unit = sql.raw(`'${r.bucket}'`);
  const tz = sql.raw(`'${TZ}'`);
  const payBucket = sql<string>`to_char(date_trunc(${unit}, ${schema.payments.verifiedAt} at time zone ${tz}), 'YYYY-MM-DD"T"HH24')`;
  const refBucket = sql<string>`to_char(date_trunc(${unit}, ${schema.refunds.createdAt} at time zone ${tz}), 'YYYY-MM-DD"T"HH24')`;
  const [pays, refs] = await Promise.all([
    db.select({ b: payBucket, v: sum(schema.payments.amount), n: count() }).from(schema.payments).where(and(eq(schema.payments.status, "successful"), gte(schema.payments.verifiedAt, r.from), lt(schema.payments.verifiedAt, r.to))).groupBy(payBucket),
    db.select({ b: refBucket, v: sum(schema.refunds.amount) }).from(schema.refunds).where(and(eq(schema.refunds.status, "completed"), gte(schema.refunds.createdAt, r.from), lt(schema.refunds.createdAt, r.to))).groupBy(refBucket),
  ]);
  // Build the full list of bucket keys in UK local time.
  const keys: string[] = [];
  const fmt = (d: Date) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
    return { y: p.year, m: p.month, d: p.day, h: p.hour };
  };
  const step = r.bucket === "hour" ? 3600000 : 86400000;
  for (let t = r.from.getTime(); t < r.to.getTime(); t += step) {
    const { y, m, d, h } = fmt(new Date(t));
    let key = `${y}-${m}-${d}T${r.bucket === "hour" ? h : "00"}`;
    if (r.bucket === "week") {
      const dt = new Date(Date.UTC(+y, +m - 1, +d));
      const dow = (dt.getUTCDay() + 6) % 7;
      const mon = new Date(dt.getTime() - dow * 86400000);
      key = `${mon.toISOString().slice(0, 10)}T00`;
    }
    if (r.bucket === "month") key = `${y}-${m}-01T00`;
    if (!keys.includes(key)) keys.push(key);
  }
  return keys.map((k) => {
    const p = pays.find((x) => x.b === k);
    const f = refs.find((x) => x.b === k);
    return { key: k, revenue: Number(p?.v ?? 0) - Number(f?.v ?? 0), orders: p?.n ?? 0 };
  });
}

export async function bestSellers(r: Range, limit = 8) {
  return db
    .select({ productId: schema.orderItems.productId, title: schema.orderItems.title, units: sql<number>`sum(${schema.orderItems.quantity})::int`, revenue: sql<number>`sum(${schema.orderItems.lineTotal})::int` })
    .from(schema.orderItems)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
    .where(and(paid, gte(schema.orders.paidAt, r.from), lt(schema.orders.paidAt, r.to)))
    .groupBy(schema.orderItems.productId, schema.orderItems.title)
    .orderBy(desc(sql`sum(${schema.orderItems.quantity})`))
    .limit(limit);
}

export async function lowStockVariants(limit = 50) {
  return db
    .select({ variantId: schema.productVariants.id, productId: schema.products.id, title: schema.products.title, variant: schema.productVariants.title, stock: schema.productVariants.stock, reserved: schema.productVariants.reserved, threshold: schema.productVariants.lowStockThreshold, sku: schema.productVariants.sku })
    .from(schema.productVariants)
    .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
    .where(and(eq(schema.productVariants.active, true), eq(schema.products.status, "published"), sql`${schema.productVariants.stock} - ${schema.productVariants.reserved} <= ${schema.productVariants.lowStockThreshold}`))
    .orderBy(sql`${schema.productVariants.stock} - ${schema.productVariants.reserved}`)
    .limit(limit);
}

export async function storeCounts() {
  const [[customers], [inStock], [pendingFulfil], [completed], [lowStock]] = await Promise.all([
    db.select({ n: count() }).from(schema.customers),
    db.select({ n: sql<number>`count(distinct ${schema.products.id})::int` }).from(schema.products).innerJoin(schema.productVariants, eq(schema.productVariants.productId, schema.products.id)).where(and(eq(schema.products.status, "published"), eq(schema.productVariants.active, true), sql`${schema.productVariants.stock} - ${schema.productVariants.reserved} > 0`)),
    db.select({ n: count() }).from(schema.orders).where(and(inArray(schema.orders.paymentStatus, ["paid", "partially_refunded"]), inArray(schema.orders.fulfilmentStatus, ["new", "processing", "ready"]))),
    db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.fulfilmentStatus, "delivered")),
    db.select({ n: count() }).from(schema.productVariants).innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId)).where(and(eq(schema.productVariants.active, true), eq(schema.products.status, "published"), sql`${schema.productVariants.stock} - ${schema.productVariants.reserved} <= ${schema.productVariants.lowStockThreshold}`)),
  ]);
  return { customers: customers.n, productsInStock: inStock.n, pendingOrders: pendingFulfil.n, completedOrders: completed.n, lowStock: lowStock.n };
}

export async function paymentCounts(r: Range) {
  const rows = await db.select({ status: schema.payments.status, n: count() }).from(schema.payments).where(and(gte(schema.payments.createdAt, r.from), lt(schema.payments.createdAt, r.to), sql`${schema.payments.provider} <> 'manual'`)).groupBy(schema.payments.status);
  const get = (s: string) => rows.find((x) => x.status === s)?.n ?? 0;
  const successful = get("successful"), failed = get("failed"), cancelled = get("cancelled"), pending = get("pending");
  const attempts = successful + failed + cancelled;
  return { successful, failed, cancelled, pending, successRate: attempts ? successful / attempts : null };
}

export const pctChange = (now: number, before: number) => (before === 0 ? (now === 0 ? 0 : null) : (now - before) / before);
