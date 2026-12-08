import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * Flutterwave v3 (https://developer.flutterwave.com). Server-side only.
 * Env: FLW_SECRET_KEY (FLWSECK_TEST-… in test mode), FLW_SECRET_HASH (the webhook "secret hash"
 * you set in the Flutterwave dashboard). The secret key is never sent to the browser.
 */
const API = "https://api.flutterwave.com/v3";

export const flutterwaveConfigured = () => Boolean(process.env.FLW_SECRET_KEY);
export const flutterwaveEnvironment = () => (process.env.FLW_SECRET_KEY?.startsWith("FLWSECK_TEST") ? "test" : "live");

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as { status?: string; message?: string; data?: unknown };
  if (!res.ok || body.status !== "success") throw new Error(body.message ? `Flutterwave: ${body.message}` : `Flutterwave HTTP ${res.status}`);
  return body.data as T;
}

export async function createPaymentLink(args: { txRef: string; amount: number; currency: string; redirectUrl: string; customer: { email: string; name: string; phone?: string | null }; orderNumber: string; methods: string[] }) {
  const data = await call<{ link: string }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: args.txRef,
      amount: (args.amount / 100).toFixed(2),
      currency: args.currency,
      redirect_url: args.redirectUrl,
      payment_options: args.methods.join(","),
      customer: { email: args.customer.email, name: args.customer.name, phonenumber: args.customer.phone ?? undefined },
      customizations: { title: "POSH JEWELS", description: `Order ${args.orderNumber}` },
      meta: { order_number: args.orderNumber },
    }),
  });
  return data.link;
}

type FlwTx = { id: number; tx_ref: string; flw_ref?: string; amount: number; charged_amount?: number; currency: string; status: string; payment_type?: string; created_at?: string; app_fee?: number; card?: { last_4digits?: string; type?: string; country?: string }; customer?: { email?: string; name?: string } };

export type Verified = { id: string; txRef: string; status: "successful" | "failed" | "pending"; amount: number; currency: string; method: string | null; raw: Record<string, unknown> };

const normalise = (t: FlwTx): Verified => ({
  id: String(t.id),
  txRef: t.tx_ref,
  status: t.status === "successful" ? "successful" : t.status === "failed" || t.status === "cancelled" ? "failed" : "pending",
  amount: Math.round(Number(t.amount) * 100),
  currency: t.currency,
  method: t.payment_type ?? null,
  // Sanitised: no full card numbers, tokens or secrets are stored.
  raw: { id: t.id, tx_ref: t.tx_ref, flw_ref: t.flw_ref, amount: t.amount, charged_amount: t.charged_amount, app_fee: t.app_fee, currency: t.currency, status: t.status, payment_type: t.payment_type, created_at: t.created_at, card: t.card ? { last_4digits: t.card.last_4digits, type: t.card.type, country: t.card.country } : undefined, customer_email: t.customer?.email },
});

export const verifyById = async (id: string) => normalise(await call<FlwTx>(`/transactions/${encodeURIComponent(id)}/verify`));
export const verifyByRef = async (txRef: string) => normalise(await call<FlwTx>(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`));

export async function refund(transactionId: string, amount: number) {
  const data = await call<{ id: number; status: string; amount_refunded?: number }>(`/transactions/${encodeURIComponent(transactionId)}/refund`, { method: "POST", body: JSON.stringify({ amount: (amount / 100).toFixed(2) }) });
  return { id: String(data.id), status: data.status === "completed" ? "completed" : "pending", raw: data };
}

/** Checks the webhook's verif-hash header against FLW_SECRET_HASH in constant time. */
export function webhookSignatureValid(header: string | null) {
  const secret = process.env.FLW_SECRET_HASH;
  if (!secret || !header) return false;
  const a = Buffer.from(header), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
