"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { issueRefund, recordManualPayment, setFulfilment } from "@/lib/server/orders";
import { audit } from "@/lib/server/audit";
import { parseMoney } from "@/lib/money";

export type OrderState = { error?: string; ok?: string } | undefined;

const fail = (e: unknown): OrderState => ({ error: e instanceof AuthError ? e.message : e instanceof Error ? e.message : "Something went wrong." });

export async function updateStatusAction(_prev: OrderState, form: FormData): Promise<OrderState> {
  try {
    const admin = await authorize("orders");
    const parsed = z
      .object({
        orderId: z.coerce.number().int().positive(),
        status: z.enum(["processing", "ready", "shipped", "delivered", "cancelled"]),
        carrier: z.string().trim().max(60).optional(),
        trackingNumber: z.string().trim().max(80).optional(),
        trackingUrl: z.union([z.literal(""), z.url().max(500)]).optional(),
        note: z.string().trim().max(500).optional(),
        notify: z.string().optional(),
      })
      .safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const d = parsed.data;
    const order = await setFulfilment(d.orderId, d.status, admin.id, { carrier: d.carrier, trackingNumber: d.trackingNumber, trackingUrl: d.trackingUrl, note: d.note, notify: d.notify === "on" });
    await audit(admin.id, "order.status", `Order ${order.number}: ${order.fulfilmentStatus} → ${d.status}`, { type: "order", id: d.orderId });
    revalidatePath(`/admin/orders/${d.orderId}`);
    return { ok: `Status updated${d.notify === "on" && ["processing", "shipped", "delivered", "cancelled"].includes(d.status) ? " and the customer notified" : ""}.` };
  } catch (e) {
    return fail(e);
  }
}

export async function addNoteAction(_prev: OrderState, form: FormData): Promise<OrderState> {
  try {
    const admin = await authorize("orders");
    const orderId = Number(form.get("orderId"));
    const note = String(form.get("note") ?? "").trim().slice(0, 1000);
    if (!note) return { error: "Write a note first." };
    await db.insert(schema.orderEvents).values({ orderId, type: "note", message: note, adminId: admin.id });
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: "Note added." };
  } catch (e) {
    return fail(e);
  }
}

export async function refundAction(_prev: OrderState, form: FormData): Promise<OrderState> {
  try {
    const admin = await authorize("payments.refund");
    const orderId = Number(form.get("orderId"));
    const amount = parseMoney(form.get("amount"));
    const reason = String(form.get("reason") ?? "").trim().slice(0, 300);
    if (amount === null || Number.isNaN(amount) || amount <= 0) return { error: "Enter the refund amount." };
    if (reason.length < 3) return { error: "Give a reason for the refund (kept in the order history)." };
    const r = await issueRefund(orderId, amount, reason, form.get("restock") === "on", admin.id);
    await audit(admin.id, "payment.refund", `Refund of £${(amount / 100).toFixed(2)} on order #${orderId} (${r.status}): ${reason}`, { type: "order", id: orderId });
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: r.status === "completed" ? "Refund issued and the customer notified." : "Refund requested; the provider is processing it." };
  } catch (e) {
    return fail(e);
  }
}

export async function manualPaymentAction(_prev: OrderState, form: FormData): Promise<OrderState> {
  try {
    const admin = await authorize("payments.reconcile");
    const orderId = Number(form.get("orderId"));
    const reference = String(form.get("reference") ?? "");
    const method = String(form.get("method") ?? "bank transfer").slice(0, 40);
    const note = String(form.get("note") ?? "").trim().slice(0, 500);
    if (form.get("confirm") !== "on") return { error: "Confirm that you have checked the funds have arrived in the business account." };
    const res = await recordManualPayment(orderId, reference, method, note, admin.id);
    await audit(admin.id, "payment.manual", `Manual payment recorded on order #${orderId} (ref ${reference}, ${method})${note ? `: ${note}` : ""}`, { type: "order", id: orderId });
    revalidatePath(`/admin/orders/${orderId}`);
    return res.status === "confirmed" ? { ok: "Payment recorded. The order is now paid and stock was deducted." } : { error: `Not recorded: ${res.status}.` };
  } catch (e) {
    return fail(e);
  }
}
