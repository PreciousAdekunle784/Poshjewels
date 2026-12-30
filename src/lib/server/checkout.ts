import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { evaluateCoupon } from "./coupons";
import { deliveryOptions, pickupOptions, type DeliveryOption } from "./shipping";
import { reserve, releaseExpired, OutOfStockError } from "./inventory";
import { getSetting } from "./settings";
import { paymentEnvironment, paymentMode } from "./payments";
import { createPaymentLink } from "./payments/flutterwave";
import { failPayment, notifyCustomer } from "./orders";
import { siteUrl } from "./request";

export const lineSchema = z.object({ variantId: z.coerce.number().int().positive(), quantity: z.coerce.number().int().min(1).max(20) });
export const addressSchema = z.object({
  country: z.string().length(2),
  state: z.string().trim().max(80).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
});

export type DeliveryMethod = "delivery" | "pickup";

export type QuoteLine = { variantId: number; productId: number; handle: string; title: string; variantTitle: string | null; unitPrice: number; quantity: number; available: number; lineTotal: number; image: string | null; categoryId: number; problem?: string };
export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  discount: number;
  coupon: { code: string; label: string; couponId: number } | null;
  couponMessage: string | null;
  method: DeliveryMethod;
  /** Home delivery options for the address. */
  options: DeliveryOption[];
  /** Bus stop collection points. */
  pickups: DeliveryOption[];
  selected: DeliveryOption | null;
  deliveryFee: number;
  total: number;
  currency: string;
  problems: string[];
};

/** The cart priced from the database: current prices, stock, delivery options and coupon. */
export async function quote(input: { lines: { variantId: number; quantity: number }[]; email?: string; method?: DeliveryMethod; address?: { country: string; state?: string; city?: string } | null; rateId?: number | null; pickupId?: number | null; couponCode?: string | null }): Promise<Quote> {
  const currency = (await getSetting("store")).currency;
  const ids = [...new Set(input.lines.map((l) => l.variantId))];
  const rows = ids.length
    ? await db
        .select({ v: schema.productVariants, p: schema.products, cat: schema.categories })
        .from(schema.productVariants)
        .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
        .innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
        .where(inArray(schema.productVariants.id, ids))
    : [];
  const images = rows.length ? await db.select().from(schema.productImages).where(inArray(schema.productImages.productId, rows.map((r) => r.p.id))) : [];
  const problems: string[] = [];
  const lines: QuoteLine[] = [];
  for (const l of input.lines) {
    const r = rows.find((x) => x.v.id === l.variantId);
    if (!r || r.p.status !== "published" || !r.v.active || !r.cat.active) {
      problems.push("An item in your bag is no longer available and has been left out.");
      continue;
    }
    const available = Math.max(0, r.v.stock - r.v.reserved);
    const unitPrice = r.v.salePrice ?? r.v.price;
    const quantity = Math.min(l.quantity, available);
    const variantTitle = r.p.options.length ? r.v.title : null;
    const line: QuoteLine = { variantId: r.v.id, productId: r.p.id, handle: r.p.handle, title: r.p.title, variantTitle, unitPrice, quantity, available, lineTotal: unitPrice * quantity, image: images.filter((i) => i.productId === r.p.id).sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? null, categoryId: r.cat.id };
    if (available === 0) line.problem = "Sold out";
    else if (quantity < l.quantity) line.problem = `Only ${available} available`;
    if (line.problem) problems.push(`${r.p.title}${variantTitle ? ` (${variantTitle})` : ""}: ${line.problem.toLowerCase()}.`);
    lines.push(line);
  }
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  let discount = 0;
  let coupon: Quote["coupon"] = null;
  let couponMessage: string | null = null;
  if (input.couponCode?.trim()) {
    const res = await evaluateCoupon(input.couponCode, { email: input.email, subtotal, lines: lines.map((l) => ({ productId: l.productId, categoryId: l.categoryId, lineTotal: l.lineTotal })) });
    if (res.ok) {
      discount = res.discount;
      coupon = { code: res.code, label: res.label, couponId: res.couponId };
    } else couponMessage = res.message;
  }
  const method: DeliveryMethod = input.method === "pickup" ? "pickup" : "delivery";
  const [options, pickups] = await Promise.all([input.address?.country ? deliveryOptions(input.address, subtotal - discount) : Promise.resolve([]), pickupOptions(subtotal - discount)]);
  const selected =
    method === "pickup"
      ? (pickups.find((o) => o.id === input.pickupId) ?? (pickups.length === 1 ? pickups[0] : null))
      : (options.find((o) => o.id === input.rateId) ?? (options.length === 1 ? options[0] : null));
  const deliveryFee = selected?.fee ?? 0;
  return { lines, subtotal, discount, coupon, couponMessage, method, options, pickups, selected, deliveryFee, total: Math.max(0, subtotal - discount) + deliveryFee, currency, problems };
}

export const placeOrderSchema = z
  .object({
    email: z.email("Enter a valid email address.").transform((e) => e.toLowerCase()),
    name: z.string().trim().min(2, "Enter your full name.").max(120),
    phone: z.string().trim().min(6, "Enter a phone number we can reach you on.").max(30),
    method: z.enum(["delivery", "pickup"]).optional().default("delivery"),
    line1: z.string().trim().max(200).optional().default(""),
    line2: z.string().trim().max(200).optional().default(""),
    city: z.string().trim().max(80).optional().default(""),
    state: z.string().trim().max(80).optional().default(""),
    postcode: z.string().trim().max(20).optional().default(""),
    country: z.string().max(2).optional().default(""),
    busStop: z.string().trim().max(120).optional().default(""),
    rateId: z.coerce.number().int().positive().nullable().optional(),
    pickupId: z.coerce.number().int().positive().nullable().optional(),
    couponCode: z.string().trim().max(40).optional().default(""),
    note: z.string().trim().max(500).optional().default(""),
    lines: z.array(lineSchema).min(1, "Your bag is empty.").max(50),
  })
  .superRefine((d, ctx) => {
    const need = (ok: boolean, message: string) => ok || ctx.addIssue({ code: "custom", message });
    if (d.method === "pickup") return void need(Boolean(d.pickupId), "Choose the bus stop you'll collect from.");
    need(d.country.length === 2, "Choose a country.");
    need(d.line1.length >= 3, "Enter your address.");
    need(d.city.length >= 2, "Enter your town or city.");
    need(d.country !== "GB" || d.postcode.length >= 5, "Enter your postcode.");
    need(Boolean(d.rateId), "Choose a delivery option.");
  });
export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

const orderNumber = () => {
  const d = new Date();
  const date = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = Array.from(randomBytes(5), (b) => alphabet[b % alphabet.length]).join("");
  return `PJ${date}-${rand}`;
};

export async function placeOrder(raw: PlaceOrderInput): Promise<{ ok: true; redirect: string } | { ok: false; error: string; problems?: string[] }> {
  const parsed = placeOrderSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const input = parsed.data;
  const mode = paymentMode();
  if (mode === "none") return { ok: false, error: "Online payments aren't connected yet, so orders can't be placed. Please check back soon." };
  const pickup = input.method === "pickup";
  if (!pickup && input.country === "NG" && !input.state) return { ok: false, error: "Choose your state." };

  await releaseExpired();
  const q = await quote({ lines: input.lines, email: input.email, method: input.method, address: pickup ? null : { country: input.country, state: input.state, city: input.city }, rateId: input.rateId, pickupId: input.pickupId, couponCode: input.couponCode });
  if (q.problems.length) return { ok: false, error: "Some items in your bag have changed. Please review your bag.", problems: q.problems };
  if (!q.lines.length) return { ok: false, error: "Your bag is empty." };
  if (pickup && (!q.selected || q.selected.kind !== "pickup" || q.selected.id !== input.pickupId)) return { ok: false, error: "That bus stop isn't available for collection any more. Please choose again." };
  if (!pickup && (!q.selected || q.selected.kind !== "rate" || q.selected.id !== input.rateId)) return { ok: false, error: "That delivery option isn't available for this address. Please choose again." };
  if (input.couponCode && !q.coupon) return { ok: false, error: q.couponMessage ?? "That code isn't valid." };
  if (q.total <= 0) return { ok: false, error: "This order has nothing to pay." };

  const inventory = await getSetting("inventory");
  const sel = q.selected!;
  const address: schema.Address = pickup
    ? { kind: "collection", line1: sel.name, city: sel.pickup!.town, postcode: sel.pickup!.postcode || undefined, country: "GB", directions: sel.pickup!.directions || undefined, times: sel.pickup!.times || undefined }
    : { kind: "delivery", line1: input.line1, line2: input.line2 || undefined, city: input.city, state: input.state || undefined, postcode: input.postcode || undefined, country: input.country, busStop: input.busStop || undefined };
  let created: { orderId: number; number: string; accessToken: string; txRef: string };
  try {
    created = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(schema.customers).where(eq(schema.customers.email, input.email)).limit(1);
      if (existing?.status === "blocked") throw new Error("We're unable to take this order online. Please contact us.");
      const [customer] = existing
        ? await tx.update(schema.customers).set({ name: input.name, phone: input.phone, ...(pickup ? {} : { lastAddress: address }), updatedAt: new Date() }).where(eq(schema.customers.id, existing.id)).returning()
        : await tx.insert(schema.customers).values({ email: input.email, name: input.name, phone: input.phone, lastAddress: pickup ? null : address }).returning();
      const number = orderNumber();
      const accessToken = randomBytes(24).toString("base64url");
      const [order] = await tx
        .insert(schema.orders)
        .values({
          number,
          accessToken,
          customerId: customer.id,
          email: input.email,
          name: input.name,
          phone: input.phone,
          shippingAddress: address,
          shippingRateId: pickup ? null : sel.id,
          pickupPointId: pickup ? sel.id : null,
          deliveryMethod: pickup ? `Bus stop collection: ${sel.name}` : sel.name,
          deliveryEstimate: sel.estimate,
          currency: q.currency,
          subtotal: q.subtotal,
          discount: q.discount,
          deliveryFee: q.deliveryFee,
          total: q.total,
          couponId: q.coupon?.couponId ?? null,
          couponCode: q.coupon?.code ?? null,
          customerNote: input.note || null,
          reservedUntil: new Date(Date.now() + inventory.reservationMinutes * 60000),
        })
        .returning();
      await tx.insert(schema.orderItems).values(q.lines.map((l) => ({ orderId: order.id, productId: l.productId, variantId: l.variantId, title: l.title, variantTitle: l.variantTitle, imageUrl: l.image, unitPrice: l.unitPrice, quantity: l.quantity, lineTotal: l.lineTotal })));
      await reserve(tx, q.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, title: l.title })));
      if (q.coupon) await tx.insert(schema.couponRedemptions).values({ couponId: q.coupon.couponId, orderId: order.id, customerId: customer.id, email: input.email, discount: q.discount });
      const txRef = `PJ-${number}-${randomBytes(4).toString("hex")}`;
      await tx.insert(schema.payments).values({ orderId: order.id, provider: mode === "flutterwave" ? "flutterwave" : "sandbox", environment: paymentEnvironment(), txRef, amount: q.total, currency: q.currency });
      await tx.insert(schema.orderEvents).values({ orderId: order.id, type: "placed", message: `Order placed online; awaiting payment of ${(q.total / 100).toFixed(2)} ${q.currency}. Stock held for ${inventory.reservationMinutes} minutes.` });
      return { orderId: order.id, number, accessToken, txRef };
    });
  } catch (e) {
    if (e instanceof OutOfStockError) return { ok: false, error: e.message };
    if (e instanceof Error && e.message.startsWith("We're unable")) return { ok: false, error: e.message };
    throw e;
  }

  let redirect: string;
  if (mode === "flutterwave") {
    try {
      const methods = (await getSetting("payments")).methods;
      redirect = await createPaymentLink({ txRef: created.txRef, amount: q.total, currency: q.currency, redirectUrl: `${siteUrl()}/checkout/return`, customer: { email: input.email, name: input.name, phone: input.phone }, orderNumber: created.number, methods });
    } catch (e) {
      await failPayment(created.txRef, `Couldn't start payment: ${e instanceof Error ? e.message : "gateway error"}`);
      return { ok: false, error: "We couldn't connect to the payment provider. Nothing has been charged; please try again in a moment." };
    }
  } else {
    redirect = `/checkout/sandbox?ref=${encodeURIComponent(created.txRef)}`;
  }
  await notifyCustomer(created.orderId, "order_placed");
  return { ok: true, redirect };
}

/** Finds an order by its number and the secret token from the customer's link (never by number alone). */
export async function orderForCustomer(number: string, token: string) {
  const [order] = await db.select().from(schema.orders).where(and(eq(schema.orders.number, number), eq(schema.orders.accessToken, token))).limit(1);
  return order ?? null;
}
