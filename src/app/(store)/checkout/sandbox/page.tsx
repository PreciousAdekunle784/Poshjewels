import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { paymentMode } from "@/lib/server/payments";
import { formatPence } from "@/lib/money";
import { SandboxButtons } from "./sandbox-buttons";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

/** Development-only stand-in for the payment provider's page. 404 unless the sandbox is enabled. */
export default async function SandboxPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  if (paymentMode() !== "sandbox") notFound();
  const { ref = "" } = await searchParams;
  const [payment] = await db.select().from(schema.payments).where(eq(schema.payments.txRef, ref)).limit(1);
  if (!payment || payment.provider !== "sandbox") notFound();
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, payment.orderId));
  return (
    <div className="container-lux max-w-xl py-16">
      <p className="eyebrow text-gold">Test payment sandbox</p>
      <h1 className="caps t-section mt-2">No real money is taken</h1>
      <p className="mt-4 text-muted">This page stands in for Flutterwave during development and testing. It is disabled on the live site.</p>
      <div className="mt-8 rounded-2xl border border-hairline bg-raised p-6">
        <p className="text-[14px] text-muted">Order {order.number}</p>
        <p className="price mt-1 text-[28px]">{formatPence(payment.amount, payment.currency)}</p>
        <SandboxButtons txRef={ref} disabled={payment.status !== "pending"} />
        {payment.status !== "pending" && <p className="mt-3 text-[13px] text-muted">This test payment is already {payment.status}.</p>}
      </div>
    </div>
  );
}
