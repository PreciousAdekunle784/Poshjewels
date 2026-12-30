import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { commit, release, restock } from "./inventory";
import { sendTemplate, type OrderSummary, type TemplateKey } from "./email";
import { getSetting } from "./settings";
import { siteUrl } from "./request";
import { formatPence } from "@/lib/money";
import { addressDetails, isCollection } from "@/lib/address";
import type { Address } from "@/db/schema";
import { refund as flwRefund, type Verified } from "./payments/flutterwave";

export const FULFILMENT_FLOW: Record<string, string[]> = {
  new: ["processing", "ready", "shipped", "cancelled"],
  processing: ["ready", "shipped", "cancelled"],
  ready: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
/** Bus stop collection orders aren't dispatched: they become ready to collect, then collected. */
export const COLLECTION_FLOW: Record<string, string[]> = {
  new: ["processing", "ready", "cancelled"],
  processing: ["ready", "cancelled"],
  ready: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};
export const flowFor = (a: Address | null | undefined) => (isCollection(a) ? COLLECTION_FLOW : FULFILMENT_FLOW);
const NEEDS_PAYMENT = new Set(["processing", "ready", "shipped", "delivered"]);
const isPaid = (s: string) => s === "paid" || s === "partially_refunded";

export const orderLink = (o: { number: string; accessToken: string }) => `${siteUrl()}/orders/${o.number}?t=${o.accessToken}`;

async function emailContext(orderId: number) {
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId));
  if (!order) return null;
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId)).orderBy(asc(schema.orderItems.id));
  const summary: OrderSummary = {
    items: items.map((i) => ({ title: i.title, variantTitle: i.variantTitle, quantity: i.quantity, lineTotal: i.lineTotal })),
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee,
    total: order.total,
    currency: order.currency,
    link: orderLink(order),
  };
  const vars: Record<string, string> = {
    name: order.name.split(" ")[0] || order.name,
    email: order.email,
    order_number: order.number,
    total: formatPence(order.total, order.currency),
    delivery_method: order.deliveryMethod,
    collection_point: isCollection(order.shippingAddress) ? [order.shippingAddress.line1, order.shippingAddress.city, order.shippingAddress.postcode].filter(Boolean).join(", ") : "",
    collection_details: isCollection(order.shippingAddress) ? addressDetails(order.shippingAddress).map((d) => `${d.label}: ${d.value}`).join("\n") : "",
    tracking: order.trackingNumber ? `Tracking: ${order.carrier ? `${order.carrier} ` : ""}${order.trackingNumber}${order.trackingUrl ? ` (${order.trackingUrl})` : ""}` : "",
    order_link: summary.link!,
  };
  return { order, items, summary, vars };
}

export async function notifyCustomer(orderId: number, key: TemplateKey, extra: Record<string, string> = {}) {
  const ctx = await emailContext(orderId);
  if (!ctx) return;
  await sendTemplate(key, ctx.order.email, { ...ctx.vars, ...extra }, { summary: ctx.summary, orderId });
}

async function adminRecipients() {
  const n = await getSetting("notifications");
  if (n.adminEmails.length) return n.adminEmails;
  // Otherwise the store's own email (Settings → Store), when one is set.
  const store = await getSetting("store");
  return store.email ? [store.email] : [];
}

/** Emails admins about variants of these products that have reached their low-stock threshold. */
export async function lowStockAlert(productIds: number[]) {
  const n = await getSetting("notifications");
  if (!n.lowStockAlerts || !productIds.length) return;
  const low = await db
    .select({ title: schema.products.title, variant: schema.productVariants.title, stock: schema.productVariants.stock, reserved: schema.productVariants.reserved, threshold: schema.productVariants.lowStockThreshold })
    .from(schema.productVariants)
    .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
    .where(and(inArray(schema.productVariants.productId, productIds), eq(schema.productVariants.active, true), sql`${schema.productVariants.stock} - ${schema.productVariants.reserved} <= ${schema.productVariants.lowStockThreshold}`));
  if (!low.length) return;
  const items = low.map((l) => `• ${l.title}${l.variant !== "Default" ? ` (${l.variant})` : ""}: ${l.stock - l.reserved} available`).join("\n");
  for (const to of await adminRecipients()) {
    await sendTemplate("low_stock", to, { items, items_count: String(low.length) }, { button: { label: "Open inventory", href: `${siteUrl()}/admin/inventory?filter=low` } });
  }
}

export type ConfirmResult = { status: "confirmed" | "already" | "discrepancy" | "not_found"; orderNumber?: string; message?: string };

/**
 * Marks a payment successful after the provider has verified it — exactly once.
 * The payment row is locked (SELECT … FOR UPDATE), so a webhook and the customer's return page
 * arriving together cannot both deduct stock or double-count revenue.
 */
export async function confirmPayment(txRef: string, v: Verified, source: string): Promise<ConfirmResult> {
  const result = await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(schema.payments).where(eq(schema.payments.txRef, txRef)).for("update");
    if (!payment) return { status: "not_found" as const };
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, payment.orderId)).for("update");
    if (payment.status === "successful") return { status: "already" as const, orderNumber: order.number };

    const problems: string[] = [];
    if (v.txRef !== txRef) problems.push(`reference mismatch (${v.txRef})`);
    if (v.currency !== payment.currency) problems.push(`currency ${v.currency}, expected ${payment.currency}`);
    if (v.amount < payment.amount) problems.push(`charged ${formatPence(v.amount, v.currency)}, expected ${formatPence(payment.amount, payment.currency)}`);
    if (problems.length) {
      await tx.update(schema.payments).set({ discrepancy: problems.join("; "), providerTransactionId: v.id, providerData: v.raw, amountCharged: v.amount, updatedAt: new Date() }).where(eq(schema.payments.id, payment.id));
      await tx.insert(schema.orderEvents).values({ orderId: order.id, type: "payment_discrepancy", message: `Payment not accepted: ${problems.join("; ")}. Review before fulfilling.` });
      return { status: "discrepancy" as const, orderNumber: order.number, message: problems.join("; ") };
    }

    const now = new Date();
    await tx
      .update(schema.payments)
      .set({ status: "successful", providerTransactionId: v.id, amountCharged: v.amount, method: v.method, providerData: v.raw, verifiedAt: now, failureReason: null, discrepancy: v.amount > payment.amount ? `Overpaid by ${formatPence(v.amount - payment.amount, v.currency)}` : null, updatedAt: now })
      .where(eq(schema.payments.id, payment.id));
    // Any other attempts on this order that are still open are superseded.
    await tx.update(schema.payments).set({ status: "cancelled", failureReason: "Superseded by a successful payment", updatedAt: now }).where(and(eq(schema.payments.orderId, order.id), eq(schema.payments.status, "pending")));
    await tx.update(schema.orders).set({ paymentStatus: "paid", paidAt: now, updatedAt: now }).where(eq(schema.orders.id, order.id));
    const { conflicts } = await commit(tx, order.id);
    await tx.update(schema.couponRedemptions).set({ status: "used" }).where(eq(schema.couponRedemptions.orderId, order.id));
    await tx.insert(schema.orderEvents).values({ orderId: order.id, type: "paid", message: `Payment of ${formatPence(v.amount, v.currency)} verified (${source}, ${payment.provider}${v.method ? `, ${v.method}` : ""}).` });
    if (conflicts.length) {
      await tx.insert(schema.orderEvents).values({ orderId: order.id, type: "stock_conflict", message: `Paid after the stock hold expired and not enough stock for: ${conflicts.join(", ")}. Restock or refund.` });
    }
    return { status: "confirmed" as const, orderNumber: order.number, orderId: order.id };
  });

  if (result.status === "confirmed" && "orderId" in result) {
    const orderId = result.orderId as number;
    await notifyCustomer(orderId, "payment_received");
    const n = await getSetting("notifications");
    if (n.newOrderAlerts) {
      const ctx = await emailContext(orderId);
      if (ctx) for (const to of await adminRecipients()) await sendTemplate("admin_new_order", to, { ...ctx.vars, name: ctx.order.name }, { summary: { ...ctx.summary, link: `${siteUrl()}/admin/orders/${orderId}` }, orderId });
    }
    const products = await db.select({ id: schema.orderItems.productId }).from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
    await lowStockAlert(products.map((p) => p.id).filter((x): x is number => x !== null));
  }
  return { status: result.status, orderNumber: result.orderNumber, message: "message" in result ? result.message : undefined };
}

/** Records an unsuccessful payment attempt and releases the order's hold (unless already paid). */
export async function failPayment(txRef: string, reason: string, v?: Verified) {
  const orderId = await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(schema.payments).where(eq(schema.payments.txRef, txRef)).for("update");
    if (!payment || payment.status !== "pending") return null;
    await tx.update(schema.payments).set({ status: "failed", failureReason: reason, providerTransactionId: v?.id ?? payment.providerTransactionId, providerData: v?.raw ?? payment.providerData, method: v?.method ?? payment.method, updatedAt: new Date() }).where(eq(schema.payments.id, payment.id));
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, payment.orderId)).for("update");
    if (!order || order.paymentStatus !== "pending") return null;
    await release(tx, order.id);
    await tx.update(schema.orders).set({ paymentStatus: "failed", updatedAt: new Date() }).where(eq(schema.orders.id, order.id));
    await tx.update(schema.couponRedemptions).set({ status: "released" }).where(and(eq(schema.couponRedemptions.orderId, order.id), eq(schema.couponRedemptions.status, "reserved")));
    await tx.insert(schema.orderEvents).values({ orderId: order.id, type: "payment_failed", message: `Payment unsuccessful: ${reason}. Reserved stock released.` });
    return order.id;
  });
  if (orderId) await notifyCustomer(orderId, "payment_failed");
  return orderId;
}

/** Changes the fulfilment status, enforcing the allowed flow and payment rules, and emails the customer. */
export async function setFulfilment(orderId: number, next: string, adminId: number, opts: { carrier?: string; trackingNumber?: string; trackingUrl?: string; note?: string; notify?: boolean } = {}) {
  const inventory = await getSetting("inventory");
  const outcome = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update");
    if (!order) throw new Error("Order not found.");
    if (!flowFor(order.shippingAddress)[order.fulfilmentStatus]?.includes(next)) throw new Error(`An order that is "${order.fulfilmentStatus}" can't move to "${next}".`);
    if (NEEDS_PAYMENT.has(next) && !isPaid(order.paymentStatus)) throw new Error("This order hasn't been paid. Only paid orders can be processed or dispatched.");
    const patch: Partial<typeof schema.orders.$inferInsert> = { fulfilmentStatus: next as typeof order.fulfilmentStatus, updatedAt: new Date() };
    if (next === "shipped") {
      patch.carrier = opts.carrier?.trim() || order.carrier;
      patch.trackingNumber = opts.trackingNumber?.trim() || order.trackingNumber;
      patch.trackingUrl = opts.trackingUrl?.trim() || order.trackingUrl;
    }
    let extra = "";
    if (next === "cancelled") {
      if (order.stockState === "held") {
        await release(tx, orderId);
        extra = " Reserved stock released.";
      } else if (order.stockState === "committed" && inventory.restockOnCancel) {
        await restock(tx, orderId, "cancel_restock", adminId);
        extra = " Items returned to stock.";
      }
      if (order.paymentStatus === "pending") patch.paymentStatus = "failed";
      await tx.update(schema.couponRedemptions).set({ status: "released" }).where(eq(schema.couponRedemptions.orderId, orderId));
      await tx.update(schema.payments).set({ status: "cancelled", failureReason: "Order cancelled", updatedAt: new Date() }).where(and(eq(schema.payments.orderId, orderId), eq(schema.payments.status, "pending")));
      if (isPaid(order.paymentStatus)) extra += " This order was paid: issue a refund from the Payments panel.";
    }
    await tx.update(schema.orders).set(patch).where(eq(schema.orders.id, orderId));
    const tracking = next === "shipped" && patch.trackingNumber ? ` Tracking ${patch.carrier ? `${patch.carrier} ` : ""}${patch.trackingNumber}.` : "";
    await tx.insert(schema.orderEvents).values({ orderId, type: `status_${next}`, message: `Status changed to ${next}.${tracking}${extra}${opts.note ? ` Note: ${opts.note}` : ""}`, adminId });
    return order;
  });
  const emailFor: Record<string, TemplateKey> = isCollection(outcome.shippingAddress)
    ? { processing: "order_processing", ready: "order_ready_collection", delivered: "order_collected", cancelled: "order_cancelled" }
    : { processing: "order_processing", shipped: "order_shipped", delivered: "order_delivered", cancelled: "order_cancelled" };
  if (opts.notify !== false && emailFor[next]) await notifyCustomer(orderId, emailFor[next]);
  return outcome;
}

/** Refunds through the payment provider (or records an out-of-band refund for manual payments). */
export async function issueRefund(orderId: number, amount: number, reason: string, wantRestock: boolean, adminId: number) {
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId));
  if (!order) throw new Error("Order not found.");
  if (!isPaid(order.paymentStatus)) throw new Error("Only paid orders can be refunded.");
  const [payment] = await db.select().from(schema.payments).where(and(eq(schema.payments.orderId, orderId), eq(schema.payments.status, "successful"))).limit(1);
  if (!payment) throw new Error("No verified payment found for this order.");
  const done = await db.select({ amount: schema.refunds.amount }).from(schema.refunds).where(and(eq(schema.refunds.orderId, orderId), inArray(schema.refunds.status, ["pending", "completed"])));
  const already = done.reduce((n, r) => n + r.amount, 0);
  const paid = payment.amountCharged ?? payment.amount;
  if (amount <= 0 || amount > paid - already) throw new Error(`You can refund up to ${formatPence(paid - already, order.currency)}.`);

  let status = "completed";
  let providerRefundId: string | null = null;
  let providerData: unknown = null;
  if (payment.provider === "flutterwave") {
    if (!payment.providerTransactionId) throw new Error("This payment has no Flutterwave transaction id.");
    const r = await flwRefund(payment.providerTransactionId, amount);
    status = r.status;
    providerRefundId = r.id;
    providerData = r.raw;
  } else if (payment.provider === "sandbox") {
    providerData = { note: "Sandbox (test) refund: no money moved." };
  } else {
    providerData = { note: "Manual payment: refund recorded as paid back outside the gateway." };
  }

  await db.transaction(async (tx) => {
    await tx.insert(schema.refunds).values({ paymentId: payment.id, orderId, amount, reason, status, providerRefundId, providerData, restock: wantRestock, adminId });
    const total = already + amount;
    await tx.update(schema.orders).set({ paymentStatus: total >= paid ? "refunded" : "partially_refunded", updatedAt: new Date() }).where(eq(schema.orders.id, orderId));
    let extra = "";
    if (wantRestock && (await restock(tx, orderId, "refund_restock", adminId))) extra = " Items returned to stock.";
    await tx.insert(schema.orderEvents).values({ orderId, type: "refund", message: `Refund of ${formatPence(amount, order.currency)} ${status === "completed" ? "issued" : "requested (pending at the provider)"}: ${reason}.${extra}`, adminId });
  });
  await notifyCustomer(orderId, "order_refunded", { refund_amount: formatPence(amount, order.currency) });
  return { status };
}

/**
 * Authorised manual reconciliation (e.g. a bank transfer received outside the gateway). Admin
 * only (permission "payments.reconcile"); requires the bank/transfer reference and is audit-logged.
 * Creates a "manual" payment record and runs the same confirmation as gateway payments.
 */
export async function recordManualPayment(orderId: number, reference: string, method: string, note: string, adminId: number) {
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId));
  if (!order) throw new Error("Order not found.");
  if (!["pending", "failed", "expired"].includes(order.paymentStatus)) throw new Error("This order is already paid or refunded.");
  if (order.fulfilmentStatus === "cancelled") throw new Error("This order is cancelled.");
  if (reference.trim().length < 4) throw new Error("Enter the payment reference shown on the bank statement or receipt.");
  const txRef = `MANUAL-${order.number}-${Date.now().toString(36).toUpperCase()}`;
  await db.insert(schema.payments).values({ orderId, provider: "manual", environment: "live", txRef, amount: order.total, currency: order.currency, method, recordedBy: adminId, status: "pending" });
  return confirmPayment(txRef, { id: `manual:${reference.trim()}`, txRef, status: "successful", amount: order.total, currency: order.currency, method, raw: { reference: reference.trim(), note, recordedBy: adminId } }, "manual reconciliation");
}
