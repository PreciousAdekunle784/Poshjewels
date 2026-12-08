import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export type DeliveryOption = { id: number; name: string; description: string; fee: number; price: number; freeOver: number | null; estimate: string | null; zone: string };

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
