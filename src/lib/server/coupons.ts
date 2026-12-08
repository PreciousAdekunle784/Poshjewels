import "server-only";
import { and, count, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

export type CouponLine = { productId: number; categoryId: number; lineTotal: number };
export type CouponResult = { ok: true; couponId: number; code: string; discount: number; label: string } | { ok: false; message: string };

/** Validates a coupon against the cart on the server and returns the discount in pence. */
export async function evaluateCoupon(rawCode: string, ctx: { email?: string; lines: CouponLine[]; subtotal: number }): Promise<CouponResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, message: "Enter a code." };
  const [c] = await db.select().from(schema.coupons).where(eq(schema.coupons.code, code)).limit(1);
  const now = new Date();
  if (!c || !c.active) return { ok: false, message: "That code isn't valid." };
  if (c.startsAt && c.startsAt > now) return { ok: false, message: "That code isn't active yet." };
  if (c.endsAt && c.endsAt < now) return { ok: false, message: "That code has expired." };
  if (c.minOrder && ctx.subtotal < c.minOrder) return { ok: false, message: `This code needs a minimum order of £${(c.minOrder / 100).toFixed(2).replace(/\.00$/, "")}.` };

  const live = inArray(schema.couponRedemptions.status, ["reserved", "used"]);
  if (c.usageLimit !== null) {
    const [{ n }] = await db.select({ n: count() }).from(schema.couponRedemptions).where(and(eq(schema.couponRedemptions.couponId, c.id), live));
    if (n >= c.usageLimit) return { ok: false, message: "That code has reached its usage limit." };
  }
  if (c.perCustomerLimit !== null && ctx.email) {
    const [{ n }] = await db.select({ n: count() }).from(schema.couponRedemptions).where(and(eq(schema.couponRedemptions.couponId, c.id), eq(schema.couponRedemptions.email, ctx.email.toLowerCase()), live));
    if (n >= c.perCustomerLimit) return { ok: false, message: "You've already used this code." };
  }

  const restricted = c.productIds.length > 0 || c.categoryIds.length > 0;
  const eligible = ctx.lines.filter((l) => !restricted || c.productIds.includes(l.productId) || c.categoryIds.includes(l.categoryId)).reduce((n, l) => n + l.lineTotal, 0);
  if (eligible <= 0) return { ok: false, message: "That code doesn't apply to the items in your bag." };
  let discount = c.type === "percent" ? Math.floor((eligible * c.value) / 100) : Math.min(c.value, eligible);
  if (c.maxDiscount !== null) discount = Math.min(discount, c.maxDiscount);
  discount = Math.max(0, Math.min(discount, ctx.subtotal));
  const label = c.type === "percent" ? `${c.value}% off${restricted ? " selected items" : ""}` : `£${(c.value / 100).toFixed(2).replace(/\.00$/, "")} off`;
  return { ok: true, couponId: c.id, code, discount, label };
}
