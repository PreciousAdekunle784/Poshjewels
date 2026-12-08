import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { verifyById, verifyByRef } from "@/lib/server/payments/flutterwave";
import { confirmPayment, failPayment } from "@/lib/server/orders";

/**
 * Flutterwave sends the customer back here. The query string is NOT trusted: the transaction is
 * verified with Flutterwave's API on the server before anything is marked paid.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const txRef = sp.get("tx_ref") ?? "";
  const transactionId = sp.get("transaction_id");
  const [payment] = txRef ? await db.select().from(schema.payments).where(eq(schema.payments.txRef, txRef)).limit(1) : [];
  if (!payment) return NextResponse.redirect(new URL("/bag", req.url));
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, payment.orderId));

  if (payment.status === "pending" && payment.provider === "flutterwave") {
    try {
      const v = transactionId ? await verifyById(transactionId) : await verifyByRef(txRef);
      if (v.txRef !== txRef) throw new Error("reference mismatch");
      if (v.status === "successful") await confirmPayment(txRef, v, "return");
      else if (v.status === "failed") await failPayment(txRef, "Payment unsuccessful", v);
    } catch {
      // Customer cancelled on Flutterwave's page, or the transaction can't be found: no charge exists.
      if (sp.get("status") === "cancelled") await failPayment(txRef, "Cancelled by the customer on the payment page");
    }
  }
  return NextResponse.redirect(new URL(`/orders/${order.number}?t=${order.accessToken}&from=checkout`, req.url));
}
