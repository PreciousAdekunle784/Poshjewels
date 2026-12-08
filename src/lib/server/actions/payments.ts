"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";
import { confirmPayment, failPayment } from "@/lib/server/orders";
import { flutterwaveConfigured, verifyByRef } from "@/lib/server/payments/flutterwave";

export type PayState = { error?: string; ok?: string } | undefined;

/** Re-verifies a transaction with Flutterwave and applies the result (idempotent). */
export async function verifyPaymentAction(_prev: PayState, form: FormData): Promise<PayState> {
  try {
    const admin = await authorize("payments");
    const id = Number(form.get("paymentId"));
    const [p] = await db.select().from(schema.payments).where(eq(schema.payments.id, id));
    if (!p) return { error: "Payment not found." };
    if (p.provider !== "flutterwave") return { error: "Only Flutterwave payments can be verified with the provider." };
    if (!flutterwaveConfigured()) return { error: "Flutterwave isn't configured (FLW_SECRET_KEY)." };
    let message: string;
    try {
      const v = await verifyByRef(p.txRef);
      if (v.status === "successful") {
        const r = await confirmPayment(p.txRef, v, "admin verification");
        message = r.status === "confirmed" ? "Verified: payment successful. The order is now paid." : r.status === "already" ? "Verified: already recorded as successful." : `Flutterwave reports a discrepancy: ${r.message}`;
      } else if (v.status === "failed") {
        await failPayment(p.txRef, "Payment unsuccessful (verified with Flutterwave)", v);
        message = "Verified: the payment was unsuccessful.";
      } else message = "Flutterwave still reports this payment as pending.";
    } catch (e) {
      message = `Flutterwave has no completed transaction for this reference (${e instanceof Error ? e.message : "not found"}).`;
    }
    await audit(admin.id, "payment.verify", `Verified ${p.txRef} with Flutterwave: ${message}`, { type: "payment", id });
    revalidatePath(`/admin/payments/${id}`);
    return { ok: message };
  } catch (e) {
    return { error: e instanceof AuthError ? e.message : e instanceof Error ? e.message : "Verification failed." };
  }
}
