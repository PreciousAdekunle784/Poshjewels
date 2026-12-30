import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { orderForCustomer } from "@/lib/server/checkout";
import { formatPence } from "@/lib/money";
import { addressDetails, addressLines, isCollection } from "@/lib/address";
import { ClearBagWhenPaid, RecheckPayment } from "./client-bits";
import { emailConfigured } from "@/lib/server/email";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

const STEPS = [
  { key: "new", label: "Order received" },
  { key: "processing", label: "Preparing" },
  { key: "ready", label: "Ready for dispatch" },
  { key: "shipped", label: "On its way" },
  { key: "delivered", label: "Delivered" },
];
const COLLECTION_STEPS = [
  { key: "new", label: "Order received" },
  { key: "processing", label: "Preparing" },
  { key: "ready", label: "Ready to collect" },
  { key: "delivered", label: "Collected" },
];

/** Customer order status. Reachable only with the secret link from the confirmation (number + token). */
export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; from?: string }> }) {
  const { number } = await params;
  const { t = "", from } = await searchParams;
  const order = await orderForCustomer(number, t);
  if (!order) notFound();
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id)).orderBy(asc(schema.orderItems.id));
  const money = (n: number) => formatPence(n, order.currency);
  const paid = order.paymentStatus === "paid" || order.paymentStatus === "partially_refunded";
  const a = order.shippingAddress;
  const collection = isCollection(a);
  const steps = collection ? COLLECTION_STEPS : STEPS;
  const stepIndex = steps.findIndex((s) => s.key === order.fulfilmentStatus);

  const headline =
    order.fulfilmentStatus === "cancelled"
      ? { title: "Order cancelled", body: "This order has been cancelled. If you were charged, we'll be in touch about your refund." }
      : order.paymentStatus === "refunded"
        ? { title: "Order refunded", body: "This order has been refunded." }
        : paid
          ? { title: from ? "Thank you" : "Your order", body: from ? `Your payment is confirmed and we're preparing your pieces.${emailConfigured() ? " A confirmation is on its way to your inbox." : " Keep this page's link to follow your order."}` : "Your payment is confirmed." }
          : order.paymentStatus === "pending"
            ? { title: "Confirming your payment", body: "We haven't received confirmation of your payment yet. This usually takes a moment." }
            : { title: "Payment not completed", body: "Your payment didn't go through, so nothing has been charged. Your bag is still saved if you'd like to try again." };

  return (
    <div className="container-lux pb-20 pt-8 lg:pt-14">
      <ClearBagWhenPaid paid={paid} />
      <p className="eyebrow text-gold">Order {order.number}</p>
      <h1 className="caps t-campaign mt-2">{headline.title}</h1>
      <p className="mt-4 max-w-[56ch] text-muted">{headline.body}</p>
      {order.paymentStatus === "pending" && <RecheckPayment number={order.number} token={t} />}
      {!paid && order.paymentStatus !== "pending" && order.fulfilmentStatus !== "cancelled" && (
        <Link href="/checkout" className="btn btn-dark mt-7">
          Try again
        </Link>
      )}

      {paid && order.fulfilmentStatus !== "cancelled" && (
        <ol className={`mt-10 grid gap-2 ${collection ? "grid-cols-4" : "grid-cols-5"}`} aria-label="Order progress">
          {steps.map((s, i) => (
            <li key={s.key} className="text-center">
              <span className={`block h-1 rounded-full ${i <= stepIndex ? "bg-gold" : "bg-hairline"}`} />
              <span className={`mt-2 block text-[11.5px] sm:text-[13px] ${i <= stepIndex ? "text-ink" : "text-muted"}`}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}
      {order.trackingNumber && (
        <p className="mt-6 text-[14.5px]">
          Tracking: {order.carrier ? `${order.carrier} · ` : ""}
          {order.trackingUrl ? (
            <a href={order.trackingUrl} className="text-gold underline underline-offset-4" target="_blank" rel="noopener noreferrer">
              {order.trackingNumber}
            </a>
          ) : (
            order.trackingNumber
          )}
        </p>
      )}

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <section className="lg:col-span-7" aria-labelledby="items">
          <h2 id="items" className="eyebrow text-gold">
            Items
          </h2>
          <ul className="mt-4 divide-y divide-hairline border-y border-hairline">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-4">
                <span>
                  <span className="block">{i.title}</span>
                  <span className="text-[13px] text-muted">
                    {i.variantTitle ? `${i.variantTitle} · ` : ""}Qty {i.quantity}
                  </span>
                </span>
                <span className="price">{money(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-1.5 text-[14px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="price">{money(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt><dd className="price">−{money(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Delivery ({order.deliveryMethod})</dt><dd className="price">{order.deliveryFee ? money(order.deliveryFee) : "Free"}</dd></div>
            <div className="mt-1 flex justify-between border-t border-hairline pt-2 text-[17px]"><dt>Total</dt><dd className="price">{money(order.total)}</dd></div>
          </dl>
        </section>
        <section className="lg:col-span-4 lg:col-start-9" aria-labelledby="deliver">
          <h2 id="deliver" className="eyebrow text-gold">
            {collection ? "Collecting from" : "Delivering to"}
          </h2>
          <address className="mt-4 not-italic leading-relaxed text-ink/90">
            {collection ? <span className="block text-muted">Bus stop collection</span> : <span className="block">{order.name}</span>}
            {addressLines(a).map((l, i) => (
              <span key={i} className="block">
                {l}
              </span>
            ))}
          </address>
          {addressDetails(a).map((d) => (
            <p key={d.label} className="mt-2 text-[13.5px] text-ink/90">
              <span className="text-muted">{d.label}:</span> {d.value}
            </p>
          ))}
          {collection && <p className="mt-3 text-[13.5px] text-muted">We&rsquo;ll email you when your order is ready to collect.</p>}
          {order.deliveryEstimate && <p className="mt-3 text-[13.5px] text-muted">Estimated delivery: {order.deliveryEstimate} after dispatch.</p>}
          <Link href="/contact" className="link-arrow mt-6">
            Questions? Contact us
          </Link>
        </section>
      </div>
    </div>
  );
}
