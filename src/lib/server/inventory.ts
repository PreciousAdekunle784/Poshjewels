import "server-only";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema, type DB } from "@/db";

/**
 * Inventory rules
 * - Checkout reserves stock (reserved += qty) only if stock − reserved covers it, in one conditional
 *   UPDATE, so two customers can never both take the last piece.
 * - A verified payment commits the reservation (stock −= qty, reserved −= qty) exactly once:
 *   orders.stock_state moves held → committed inside the payment transaction.
 * - Failed, expired or cancelled checkouts release the reservation (held → released).
 * - Every change to physical stock writes a stock_movements row.
 */
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

export class OutOfStockError extends Error {
  constructor(public variantId: number, public title: string) {
    super(`Sorry, ${title} has just sold out or doesn't have enough stock for that quantity.`);
  }
}

export async function reserve(tx: Tx, items: { variantId: number; quantity: number; title: string }[]) {
  for (const it of items) {
    const rows = await tx
      .update(schema.productVariants)
      .set({ reserved: sql`${schema.productVariants.reserved} + ${it.quantity}` })
      .where(and(eq(schema.productVariants.id, it.variantId), eq(schema.productVariants.active, true), sql`${schema.productVariants.stock} - ${schema.productVariants.reserved} >= ${it.quantity}`))
      .returning({ id: schema.productVariants.id });
    if (!rows.length) throw new OutOfStockError(it.variantId, it.title);
  }
}

async function orderLines(tx: Tx, orderId: number) {
  return tx.select({ variantId: schema.orderItems.variantId, productId: schema.orderItems.productId, quantity: schema.orderItems.quantity, title: schema.orderItems.title }).from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
}

/** Releases a held reservation. No-op unless the order is still holding stock. */
export async function release(tx: Tx, orderId: number) {
  const moved = await tx.update(schema.orders).set({ stockState: "released", reservedUntil: null }).where(and(eq(schema.orders.id, orderId), eq(schema.orders.stockState, "held"))).returning({ id: schema.orders.id });
  if (!moved.length) return false;
  for (const l of await orderLines(tx, orderId)) {
    if (!l.variantId) continue;
    await tx
      .update(schema.productVariants)
      .set({ reserved: sql`greatest(${schema.productVariants.reserved} - ${l.quantity}, 0)` })
      .where(eq(schema.productVariants.id, l.variantId));
  }
  return true;
}

/**
 * Deducts stock for a paid order, once. From "held" it converts the reservation; from "released"
 * (the payment arrived after the hold expired) it deducts directly if stock allows, otherwise it
 * flags a stock conflict for the team to resolve (refund or restock) — it never goes negative.
 */
export async function commit(tx: Tx, orderId: number): Promise<{ conflicts: string[] }> {
  const [order] = await tx.select({ stockState: schema.orders.stockState }).from(schema.orders).where(eq(schema.orders.id, orderId)).for("update");
  if (!order || (order.stockState !== "held" && order.stockState !== "released")) return { conflicts: [] };
  const fromHeld = order.stockState === "held";
  const conflicts: string[] = [];
  for (const l of await orderLines(tx, orderId)) {
    if (!l.variantId) continue;
    const rows = await tx
      .update(schema.productVariants)
      .set({
        stock: sql`${schema.productVariants.stock} - ${l.quantity}`,
        reserved: fromHeld ? sql`greatest(${schema.productVariants.reserved} - ${l.quantity}, 0)` : schema.productVariants.reserved,
        updatedAt: new Date(),
      })
      .where(and(eq(schema.productVariants.id, l.variantId), gte(schema.productVariants.stock, l.quantity)))
      .returning({ stock: schema.productVariants.stock });
    if (!rows.length) {
      conflicts.push(l.title);
      if (fromHeld) await tx.update(schema.productVariants).set({ reserved: sql`greatest(${schema.productVariants.reserved} - ${l.quantity}, 0)` }).where(eq(schema.productVariants.id, l.variantId));
      continue;
    }
    await tx.insert(schema.stockMovements).values({ variantId: l.variantId, productId: l.productId, change: -l.quantity, stockAfter: rows[0].stock, reason: "sale", orderId });
  }
  await tx.update(schema.orders).set({ stockState: conflicts.length ? "conflict" : "committed", reservedUntil: null }).where(eq(schema.orders.id, orderId));
  return { conflicts };
}

/** Returns a committed order's items to stock (cancellation or refund). Only once per order. */
export async function restock(tx: Tx, orderId: number, reason: "cancel_restock" | "refund_restock", adminId: number | null) {
  const moved = await tx.update(schema.orders).set({ stockState: "restocked" }).where(and(eq(schema.orders.id, orderId), eq(schema.orders.stockState, "committed"))).returning({ id: schema.orders.id });
  if (!moved.length) return false;
  for (const l of await orderLines(tx, orderId)) {
    if (!l.variantId) continue;
    const [v] = await tx
      .update(schema.productVariants)
      .set({ stock: sql`${schema.productVariants.stock} + ${l.quantity}`, updatedAt: new Date() })
      .where(eq(schema.productVariants.id, l.variantId))
      .returning({ stock: schema.productVariants.stock });
    if (v) await tx.insert(schema.stockMovements).values({ variantId: l.variantId, productId: l.productId, change: l.quantity, stockAfter: v.stock, reason, orderId, adminId });
  }
  return true;
}

/** Manual stock change from the admin, recorded with its reason. */
export async function adjustStock(variantId: number, mode: "increase" | "decrease" | "set", amount: number, adminId: number, note: string | null) {
  return db.transaction(async (tx) => {
    const [v] = await tx.select().from(schema.productVariants).where(eq(schema.productVariants.id, variantId)).for("update");
    if (!v) throw new Error("Variant not found.");
    const next = mode === "increase" ? v.stock + amount : mode === "decrease" ? v.stock - amount : amount;
    if (next < 0) throw new Error(`Stock can't go below zero (currently ${v.stock}).`);
    if (next < v.reserved) throw new Error(`${v.reserved} of these are held by customers checking out right now; stock can't go below that.`);
    await tx.update(schema.productVariants).set({ stock: next, updatedAt: new Date() }).where(eq(schema.productVariants.id, variantId));
    const reason = mode === "increase" ? "manual_increase" : mode === "decrease" ? "manual_decrease" : "manual_set";
    await tx.insert(schema.stockMovements).values({ variantId, productId: v.productId, change: next - v.stock, stockAfter: next, reason, adminId, note });
    return { before: v.stock, after: next, productId: v.productId };
  });
}

/**
 * Expires unpaid checkouts whose hold has lapsed: releases stock and coupon uses. Called before
 * checkout and from admin pages, and by the scheduled job (/api/cron/release-expired).
 */
export async function releaseExpired() {
  const stale = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(and(eq(schema.orders.paymentStatus, "pending"), eq(schema.orders.stockState, "held"), lt(schema.orders.reservedUntil, new Date())))
    .limit(200);
  for (const o of stale) {
    await db.transaction(async (tx) => {
      const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, o.id)).for("update");
      if (!order || order.paymentStatus !== "pending") return;
      await release(tx, o.id);
      await tx.update(schema.orders).set({ paymentStatus: "expired", updatedAt: new Date() }).where(eq(schema.orders.id, o.id));
      await tx.update(schema.payments).set({ status: "cancelled", failureReason: "Checkout expired before payment", updatedAt: new Date() }).where(and(eq(schema.payments.orderId, o.id), eq(schema.payments.status, "pending")));
      await tx.update(schema.couponRedemptions).set({ status: "released" }).where(and(eq(schema.couponRedemptions.orderId, o.id), eq(schema.couponRedemptions.status, "reserved")));
      await tx.insert(schema.orderEvents).values({ orderId: o.id, type: "expired", message: "Checkout expired without payment; reserved stock released." });
    });
  }
  return stale.length;
}
