import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { getSetting } from "@/lib/server/settings";
import { formatPence } from "@/lib/money";
import { addressDetails, addressLines, isCollection } from "@/lib/address";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Invoice" };

/** Printable invoice / packing slip (Ctrl/Cmd+P). */
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders");
  const id = Number((await params).id);
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id));
  if (!o) notFound();
  const [items, store] = await Promise.all([db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)).orderBy(asc(schema.orderItems.id)), getSetting("store")]);
  const money = (n: number) => formatPence(n, o.currency);
  const a = o.shippingAddress;
  const paid = ["paid", "partially_refunded", "refunded"].includes(o.paymentStatus);
  return (
    <div className="mx-auto max-w-[820px] bg-white p-8 text-[13.5px] text-[#16130f] print:p-0">
      <div className="mb-6 flex justify-end print:hidden"><PrintButton /></div>
      <header className="flex items-start justify-between border-b-2 border-[#16130f] pb-5">
        <div>
          <p className="wordmark text-[22px]">{store.name}</p>
          <p className="mt-2 whitespace-pre-line text-neutral-600">{[store.address, store.email, store.phone].filter(Boolean).join("\n")}</p>
        </div>
        <div className="text-right">
          <p className="font-serif text-[28px]">{paid ? "Invoice" : "Order summary"}</p>
          <p>Order {o.number}</p>
          <p className="text-neutral-600">{new Date(o.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
          <p className="mt-1 font-medium">{paid ? `Paid${o.paidAt ? ` ${new Date(o.paidAt).toLocaleDateString("en-GB")}` : ""}` : "Not paid"}</p>
        </div>
      </header>
      <section className="grid grid-cols-2 gap-6 py-5">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{isCollection(a) ? "Customer · collecting from" : "Bill / ship to"}</p><p className="mt-1 leading-relaxed">{o.name}{addressLines(a).map((l, i) => <span key={i} className="block">{l}</span>)}</p>{addressDetails(a).map((d) => <p key={d.label} className="mt-1 text-neutral-600">{d.label}: {d.value}</p>)}</div>
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">Contact</p><p className="mt-1 leading-relaxed">{o.email}<br />{o.phone}</p><p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">Delivery</p><p className="mt-1">{o.deliveryMethod}</p></div>
      </section>
      <table className="w-full border-collapse">
        <thead><tr className="border-b border-neutral-300 text-left text-[11px] uppercase tracking-[0.06em] text-neutral-500"><th className="py-2">Item</th><th className="py-2">SKU</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Total</th></tr></thead>
        <tbody>{items.map((i) => <tr key={i.id} className="border-b border-neutral-200"><td className="py-2.5">{i.title}{i.variantTitle ? ` · ${i.variantTitle}` : ""}</td><td className="py-2.5 font-mono text-[12px]">{i.sku ?? ""}</td><td className="py-2.5 text-right">{money(i.unitPrice)}</td><td className="py-2.5 text-right">{i.quantity}</td><td className="py-2.5 text-right">{money(i.lineTotal)}</td></tr>)}</tbody>
      </table>
      <dl className="ml-auto mt-4 w-64 space-y-1">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
        {o.discount > 0 && <div className="flex justify-between"><dt>Discount{o.couponCode ? ` (${o.couponCode})` : ""}</dt><dd>−{money(o.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd>{o.deliveryFee ? money(o.deliveryFee) : "Free"}</dd></div>
        <div className="flex justify-between border-t border-[#16130f] pt-2 text-[15px] font-semibold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
      </dl>
      <p className="mt-10 text-center text-[12px] text-neutral-500">Thank you for shopping with {store.name}. Quality &amp; Durability.</p>
    </div>
  );
}
