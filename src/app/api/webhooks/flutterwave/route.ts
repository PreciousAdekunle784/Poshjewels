import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { verifyById, webhookSignatureValid } from "@/lib/server/payments/flutterwave";
import { confirmPayment, failPayment } from "@/lib/server/orders";

/**
 * Flutterwave webhook. Set its URL to https://<your-domain>/api/webhooks/flutterwave and a
 * "secret hash" (FLW_SECRET_HASH) in the Flutterwave dashboard.
 * - Rejects requests without the correct verif-hash header.
 * - Stores each delivery once (unique dedupe key): repeated deliveries are acknowledged and ignored.
 * - Never trusts the body: re-verifies the transaction with Flutterwave's API before acting.
 */
export async function POST(req: NextRequest) {
  if (!webhookSignatureValid(req.headers.get("verif-hash"))) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { event?: string; data?: { id?: number | string; tx_ref?: string; status?: string } } | null;
  const id = body?.data?.id;
  const txRef = body?.data?.tx_ref;
  if (!id || !txRef) return NextResponse.json({ ok: true, ignored: "no transaction" });

  const dedupeKey = `flw:${body?.event ?? "event"}:${id}:${body?.data?.status ?? ""}`;
  const inserted = await db.insert(schema.webhookEvents).values({ provider: "flutterwave", dedupeKey, payload: body }).onConflictDoNothing().returning({ id: schema.webhookEvents.id });
  if (!inserted.length) return NextResponse.json({ ok: true, duplicate: true });

  let result = "ignored";
  try {
    const v = await verifyById(String(id));
    if (v.txRef !== txRef) result = "reference mismatch";
    else if (v.status === "successful") result = (await confirmPayment(txRef, v, "webhook")).status;
    else if (v.status === "failed") result = (await failPayment(txRef, "Payment unsuccessful", v)) ? "failed" : "already handled";
    else result = "pending";
  } catch (e) {
    result = `error: ${e instanceof Error ? e.message : "unknown"}`;
    await db.update(schema.webhookEvents).set({ result }).where(eq(schema.webhookEvents.id, inserted[0].id));
    // 500 so Flutterwave retries later; the dedupe row is removed so the retry is processed.
    await db.delete(schema.webhookEvents).where(eq(schema.webhookEvents.id, inserted[0].id));
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  await db.update(schema.webhookEvents).set({ result, processedAt: new Date() }).where(eq(schema.webhookEvents.id, inserted[0].id));
  return NextResponse.json({ ok: true, result });
}
