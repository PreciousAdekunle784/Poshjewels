"use server";

import { z } from "zod";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { lineSchema, placeOrder, quote, type PlaceOrderInput } from "@/lib/server/checkout";
import { confirmPayment, failPayment } from "@/lib/server/orders";
import { paymentMode } from "@/lib/server/payments";
import { verifyByRef } from "@/lib/server/payments/flutterwave";
import { orderForCustomer } from "@/lib/server/checkout";

const quoteInput = z.object({
  lines: z.array(lineSchema).max(50),
  email: z.string().max(200).optional(),
  method: z.enum(["delivery", "pickup"]).optional(),
  address: z.object({ country: z.string().max(2), state: z.string().max(80).optional(), city: z.string().max(80).optional() }).nullable().optional(),
  rateId: z.number().int().nullable().optional(),
  pickupId: z.number().int().nullable().optional(),
  couponCode: z.string().max(40).nullable().optional(),
});

export async function quoteAction(input: z.input<typeof quoteInput>) {
  const parsed = quoteInput.safeParse(input);
  if (!parsed.success) return null;
  return quote(parsed.data);
}

export async function placeOrderAction(input: PlaceOrderInput) {
  return placeOrder(input);
}

/** Development sandbox only: completes or declines a test payment. Refused in any other mode. */
export async function sandboxPayAction(ref: string, outcome: "pay" | "decline") {
  if (paymentMode() !== "sandbox") return { ok: false as const, error: "The test payment sandbox is not enabled." };
  const [payment] = await db.select().from(schema.payments).where(eq(schema.payments.txRef, ref)).limit(1);
  if (!payment || payment.provider !== "sandbox") return { ok: false as const, error: "Unknown test payment." };
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, payment.orderId));
  if (outcome === "pay") {
    await confirmPayment(ref, { id: `SBX-${payment.id}`, txRef: ref, status: "successful", amount: payment.amount, currency: payment.currency, method: "sandbox card", raw: { sandbox: true } }, "sandbox");
  } else {
    await failPayment(ref, "Declined in the test sandbox");
  }
  return { ok: true as const, redirect: `/orders/${order.number}?t=${order.accessToken}&from=checkout` };
}

/** Lets a customer re-check a pending payment with Flutterwave (covers a missed webhook). */
export async function recheckPaymentAction(number: string, token: string) {
  const order = await orderForCustomer(number, token);
  if (!order || order.paymentStatus !== "pending" || paymentMode() !== "flutterwave") return;
  const pending = await db.select().from(schema.payments).where(eq(schema.payments.orderId, order.id));
  for (const p of pending.filter((x) => x.status === "pending" && x.provider === "flutterwave")) {
    try {
      const v = await verifyByRef(p.txRef);
      if (v.status === "successful") await confirmPayment(p.txRef, v, "customer re-check");
      else if (v.status === "failed") await failPayment(p.txRef, "Payment unsuccessful", v);
    } catch {
      /* not found yet at the provider: leave pending */
    }
  }
}
