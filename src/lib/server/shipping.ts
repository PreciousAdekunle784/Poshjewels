import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export type DeliveryOption = {
  kind: "rate" | "pickup";
  id: number;
  name: string;
  description: string;
  fee: number;
  price: number;
  freeOver: number | null;
  estimate: string | null;
  zone: string;
  /** Bus stop collection points only. */
  pickup?: { town: string; postcode: string; directions: string; times: string };
};

const norm = (s?: string | null) => (s ?? "").trim().toLowerCase();

/** Countries with at least one active zone (for the checkout country list). "*" = worldwide zone exists. */
export async function deliverableCountries() {
  const zones = await db.select().from(schema.shippingZones).where(eq(schema.shippingZones.active, true));
  return { worldwide: zones.some((z) => z.countries.includes("*")), countries: [...new Set(zones.flatMap((z) => z.countries).filter((c) => c !== "*"))] };
}

/**
 * Delivery options for an address. Zones match by country, then optionally state and city; the most
 * specific matching zones win (a Lagos zone overrides an all-Nigeria zone). Fees come from the rate,
 * free when the order (after discount) reaches the rate's free-delivery threshold.
 */
export async function deliveryOptions(address: { country: string; state?: string; city?: string }, orderValue: number): Promise<DeliveryOption[]> {
  const zones = await db.select().from(schema.shippingZones).where(eq(schema.shippingZones.active, true)).orderBy(asc(schema.shippingZones.sortOrder));
  const scored = zones
    .map((z) => {
      const countryHit = z.countries.includes(address.country) ? 1 : z.countries.includes("*") ? 0 : -1;
      if (countryHit < 0) return null;
      if (z.states.length && !z.states.map(norm).includes(norm(address.state))) return null;
      if (z.cities.length && !z.cities.map(norm).includes(norm(address.city))) return null;
      return { z, score: countryHit + (z.states.length ? 2 : 0) + (z.cities.length ? 4 : 0) };
    })
    .filter((x): x is { z: (typeof zones)[number]; score: number } => x !== null);
  if (!scored.length) return [];
  const best = Math.max(...scored.map((s) => s.score));
  const chosen = scored.filter((s) => s.score === best).map((s) => s.z);
  const rates = await db.select().from(schema.shippingRates).where(eq(schema.shippingRates.active, true)).orderBy(asc(schema.shippingRates.sortOrder), asc(schema.shippingRates.price));
  return rates
    .filter((r) => chosen.some((z) => z.id === r.zoneId))
    .map((r) => ({
      kind: "rate" as const,
      id: r.id,
      name: r.name,
      description: r.description,
      price: r.price,
      freeOver: r.freeOver,
      fee: r.freeOver !== null && orderValue >= r.freeOver ? 0 : r.price,
      estimate: r.minDays !== null && r.maxDays !== null ? (r.minDays === r.maxDays ? `${r.minDays} working day${r.minDays === 1 ? "" : "s"}` : `${r.minDays}–${r.maxDays} working days`) : null,
      zone: chosen.find((z) => z.id === r.zoneId)!.name,
    }));
}

/** Active bus stop collection points, priced for this order (free over the stop's threshold). */
export async function pickupOptions(orderValue: number): Promise<DeliveryOption[]> {
  const points = await db.select().from(schema.pickupPoints).where(eq(schema.pickupPoints.active, true)).orderBy(asc(schema.pickupPoints.sortOrder), asc(schema.pickupPoints.town), asc(schema.pickupPoints.name));
  return points.map((p) => ({
    kind: "pickup" as const,
    id: p.id,
    name: p.name,
    description: [p.town, p.postcode].filter(Boolean).join(", "),
    price: p.price,
    freeOver: p.freeOver,
    fee: p.freeOver !== null && orderValue >= p.freeOver ? 0 : p.price,
    estimate: null,
    zone: "Bus stop collection",
    pickup: { town: p.town, postcode: p.postcode, directions: p.directions, times: p.times },
  }));
}

/** How many collection points customers can choose from (for the checkout page). */
export async function pickupCount() {
  const rows = await db.select({ id: schema.pickupPoints.id }).from(schema.pickupPoints).where(eq(schema.pickupPoints.active, true));
  return rows.length;
}
