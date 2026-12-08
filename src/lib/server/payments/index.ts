import "server-only";
import { flutterwaveConfigured, flutterwaveEnvironment } from "./flutterwave";

/**
 * Which payment path checkout uses:
 * - "flutterwave": FLW_SECRET_KEY is set (test or live keys).
 * - "sandbox": PAYMENTS_SANDBOX=1 for local development and QA only. Refused on a Vercel production
 *   deployment and whenever Flutterwave is configured, so it can never take the place of real payments.
 * - "none": checkout explains that payments aren't connected and takes no orders.
 */
export type PaymentMode = "flutterwave" | "sandbox" | "none";

export function paymentMode(): PaymentMode {
  if (flutterwaveConfigured()) return "flutterwave";
  if (process.env.PAYMENTS_SANDBOX === "1" && process.env.VERCEL_ENV !== "production") return "sandbox";
  return "none";
}

export const paymentEnvironment = () => (paymentMode() === "flutterwave" ? flutterwaveEnvironment() : "test");
