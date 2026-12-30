import type { Metadata } from "next";
import { paymentMode } from "@/lib/server/payments";
import { deliverableCountries, pickupCount } from "@/lib/server/shipping";
import { releaseExpired } from "@/lib/server/inventory";
import { COUNTRIES } from "@/lib/geo";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  await releaseExpired();
  const mode = paymentMode();
  const [{ worldwide, countries }, pickups] = await Promise.all([deliverableCountries(), pickupCount()]);
  const list = (worldwide ? Object.keys(COUNTRIES) : countries.filter((c) => c in COUNTRIES)).map((code) => ({ code, name: COUNTRIES[code] }));
  return (
    <div className="container-lux pb-20 pt-8 lg:pt-12">
      <p className="eyebrow text-gold">Secure checkout</p>
      <h1 className="caps t-campaign mt-2">Checkout</h1>
      <CheckoutForm countries={list} mode={mode} pickupCount={pickups} />
    </div>
  );
}
