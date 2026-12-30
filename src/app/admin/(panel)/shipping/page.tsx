import type { Metadata } from "next";
import Link from "next/link";
import { asc, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatPence } from "@/lib/money";
import { COUNTRIES, NIGERIAN_STATES } from "@/lib/geo";
import { Badge, Card, EmptyState, Notice, PageHeader, Stat } from "@/components/admin/ui";
import { PickupForm, RateForm, ZoneForm } from "./shipping-forms";

export const metadata: Metadata = { title: "Shipping & Delivery" };

export default async function ShippingPage() {
  await requireAdmin("shipping");
  const [zones, rates, status, pickups] = await Promise.all([
    db.select().from(schema.shippingZones).orderBy(asc(schema.shippingZones.sortOrder), asc(schema.shippingZones.id)),
    db.select().from(schema.shippingRates).orderBy(asc(schema.shippingRates.sortOrder), asc(schema.shippingRates.price)),
    db.select({ s: schema.orders.fulfilmentStatus, n: sql<number>`count(*)::int` }).from(schema.orders).where(inArray(schema.orders.paymentStatus, ["paid", "partially_refunded"])).groupBy(schema.orders.fulfilmentStatus),
    db.select().from(schema.pickupPoints).orderBy(asc(schema.pickupPoints.sortOrder), asc(schema.pickupPoints.town), asc(schema.pickupPoints.name)),
  ]);
  const n = (s: string) => status.find((x) => x.s === s)?.n ?? 0;
  const where = (z: (typeof zones)[number]) => [z.countries.map((c) => (c === "*" ? "Rest of the world" : COUNTRIES[c] ?? c)).join(", "), z.states.length ? `${z.states.length} state${z.states.length === 1 ? "" : "s"}: ${z.states.slice(0, 4).join(", ")}${z.states.length > 4 ? "…" : ""}` : "", z.cities.length ? `cities: ${z.cities.join(", ")}` : ""].filter(Boolean).join(" · ");
  return (
    <div className="space-y-5">
      <PageHeader title="Shipping & Delivery" description="Where you deliver and what it costs. Checkout shows the options for the customer's address and adds the charge to the total." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="To prepare" value={n("new") + n("processing")} href="/admin/orders?fulfilment=open" tone={n("new") + n("processing") ? "warn" : "default"} />
        <Stat label="Ready for dispatch" value={n("ready")} href="/admin/orders?fulfilment=ready" />
        <Stat label="In transit" value={n("shipped")} href="/admin/orders?fulfilment=shipped" />
        <Stat label="Delivered" value={n("delivered")} href="/admin/orders?fulfilment=delivered" tone="good" />
      </div>
      <Notice tone="info">Tracking numbers and dispatch are recorded on each order (Orders → open an order → Fulfilment). The customer is emailed when you mark an order as shipped; nothing is marked shipped automatically.</Notice>
      {zones.length === 0 && pickups.length === 0 && <Card><EmptyState title="No delivery zones yet">Customers can&rsquo;t check out until at least one zone with a delivery option, or a bus stop collection point, exists. Start with your main country, e.g. United Kingdom.</EmptyState></Card>}
      {zones.map((z) => {
        const zr = rates.filter((r) => r.zoneId === z.id);
        return (
          <Card key={z.id} title={<span className="flex items-center gap-2">{z.name} {!z.active && <Badge>Inactive</Badge>}</span>} actions={<span className="text-[12.5px] text-neutral-500">{where(z)}</span>}>
            {zr.length === 0 ? <p className="mb-4 text-[13.5px] text-amber-800">No delivery options in this zone yet: customers here can&rsquo;t check out.</p> : (
              <ul className="mb-4 grid gap-2">
                {zr.map((r) => (
                  <li key={r.id}>
                    <details className="rounded-lg border border-adm-line">
                      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13.5px]">
                        <span className="font-medium">{r.name}{!r.active && <span className="ml-2"><Badge>Inactive</Badge></span>}</span>
                        <span className="text-neutral-600">{r.price ? formatPence(r.price) : "Free"}{r.freeOver !== null ? ` · free over ${formatPence(r.freeOver)}` : ""}{r.minDays !== null ? ` · ${r.minDays}–${r.maxDays} working days` : ""}</span>
                      </summary>
                      <div className="border-t border-adm-line p-4"><RateForm rate={r} zoneId={z.id} /></div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
            <details className="rounded-lg border border-dashed border-adm-line"><summary className="cursor-pointer px-4 py-3 text-[13.5px] font-medium text-gold-deep">+ Add a delivery option</summary><div className="border-t border-adm-line p-4"><RateForm zoneId={z.id} /></div></details>
            <details className="mt-3"><summary className="cursor-pointer text-[13px] text-neutral-600 hover:text-neutral-900">Edit zone</summary><div className="mt-3"><ZoneForm zone={z} countries={COUNTRIES} states={NIGERIAN_STATES} /></div></details>
          </Card>
        );
      })}
      <Card title="Bus stop collection" actions={<span className="text-[12.5px] text-neutral-500">{pickups.filter((p) => p.active).length} active</span>}>
        <p className="mb-4 text-[13.5px] text-neutral-600">Popular bus stops where customers can collect their order instead of home delivery. At checkout they choose &ldquo;Collect from a bus stop&rdquo; and pick one of these. When the order is ready, mark it <span className="font-medium">Ready for collection</span> and the customer is emailed the stop, where to meet and the times.</p>
        {pickups.length > 0 && (
          <ul className="mb-4 grid gap-2">
            {pickups.map((p) => (
              <li key={p.id}>
                <details className="rounded-lg border border-adm-line">
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13.5px]">
                    <span className="font-medium">{p.name}<span className="font-normal text-neutral-500"> · {[p.town, p.postcode].filter(Boolean).join(", ")}</span>{!p.active && <span className="ml-2"><Badge>Inactive</Badge></span>}</span>
                    <span className="text-neutral-600">{p.price ? formatPence(p.price) : "Free"}{p.freeOver !== null ? ` · free over ${formatPence(p.freeOver)}` : ""}{p.times ? ` · ${p.times}` : ""}</span>
                  </summary>
                  <div className="border-t border-adm-line p-4"><PickupForm pickup={p} /></div>
                </details>
              </li>
            ))}
          </ul>
        )}
        <details className="rounded-lg border border-dashed border-adm-line" open={pickups.length === 0}><summary className="cursor-pointer px-4 py-3 text-[13.5px] font-medium text-gold-deep">+ Add a bus stop</summary><div className="border-t border-adm-line p-4"><PickupForm /></div></details>
      </Card>
      <Card title="Add a delivery zone"><ZoneForm countries={COUNTRIES} states={NIGERIAN_STATES} /></Card>
      <p className="text-[12.5px] text-neutral-500">Tip: for Nigeria, create one zone for the whole country and extra zones for specific states (e.g. Lagos) or cities; the most specific match is used at checkout. <Link href="/checkout" className="underline">Preview checkout</Link>.</p>
    </div>
  );
}
