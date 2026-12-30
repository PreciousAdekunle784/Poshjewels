"use server";

import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";
import { parseMoney } from "@/lib/money";
import { COUNTRIES, NIGERIAN_STATES } from "@/lib/geo";

export type ShipState = { error?: string; ok?: string } | undefined;
const err = (e: unknown): ShipState => ({ error: e instanceof AuthError ? e.message : e instanceof Error ? e.message : "Something went wrong." });

export async function saveZone(_prev: ShipState, form: FormData): Promise<ShipState> {
  try {
    const admin = await authorize("shipping");
    const id = Number(form.get("id")) || null;
    const name = String(form.get("name") ?? "").trim().slice(0, 80);
    if (name.length < 2) return { error: "Give the zone a name." };
    const countries = form.getAll("countries").map(String).filter((c) => c === "*" || c in COUNTRIES);
    if (!countries.length) return { error: "Choose at least one country." };
    const states = form.getAll("states").map(String).filter((s) => NIGERIAN_STATES.includes(s));
    if (states.length && !(countries.length === 1 && countries[0] === "NG")) return { error: "States can only be chosen for a Nigeria-only zone." };
    const cities = String(form.get("cities") ?? "").split(",").map((c) => c.trim()).filter(Boolean).slice(0, 100);
    const values = { name, countries, states, cities, active: form.get("active") === "on", sortOrder: Number(form.get("sortOrder")) || 0 };
    if (id) await db.update(schema.shippingZones).set(values).where(eq(schema.shippingZones.id, id));
    else await db.insert(schema.shippingZones).values(values);
    await audit(admin.id, id ? "shipping.zone.update" : "shipping.zone.create", `${id ? "Updated" : "Created"} delivery zone “${name}”`, { type: "zone", id: id ?? name });
    revalidatePath("/admin/shipping");
    return { ok: "Zone saved." };
  } catch (e) {
    return err(e);
  }
}

export async function saveRate(_prev: ShipState, form: FormData): Promise<ShipState> {
  try {
    const admin = await authorize("shipping");
    const parsed = z
      .object({
        id: z.coerce.number().int().optional(),
        zoneId: z.coerce.number().int().positive(),
        name: z.string().trim().min(2, "Name the delivery option.").max(80),
        description: z.string().trim().max(160).optional().default(""),
        minDays: z.preprocess((v) => (v === "" ? null : Number(v)), z.number().int().min(0).max(120).nullable()),
        maxDays: z.preprocess((v) => (v === "" ? null : Number(v)), z.number().int().min(0).max(120).nullable()),
      })
      .safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const r = parsed.data;
    const price = parseMoney(form.get("price"));
    const freeOver = parseMoney(form.get("freeOver"));
    if (price === null || Number.isNaN(price)) return { error: "Enter the delivery charge (0 for free)." };
    if (Number.isNaN(freeOver)) return { error: "The free-delivery threshold must be an amount." };
    if ((r.minDays === null) !== (r.maxDays === null) || (r.minDays !== null && r.maxDays !== null && r.maxDays < r.minDays)) return { error: "Give both delivery-time numbers, with the maximum at least the minimum." };
    const values = { zoneId: r.zoneId, name: r.name, description: r.description, price, freeOver, minDays: r.minDays, maxDays: r.maxDays, active: form.get("active") === "on", sortOrder: Number(form.get("sortOrder")) || 0 };
    if (r.id) await db.update(schema.shippingRates).set(values).where(eq(schema.shippingRates.id, r.id));
    else await db.insert(schema.shippingRates).values(values);
    await audit(admin.id, r.id ? "shipping.rate.update" : "shipping.rate.create", `${r.id ? "Updated" : "Created"} delivery option “${r.name}” at £${(price / 100).toFixed(2)}`, { type: "rate", id: r.id ?? r.name });
    revalidatePath("/admin/shipping");
    return { ok: "Delivery option saved. Checkout uses it straight away." };
  } catch (e) {
    return err(e);
  }
}

export async function deleteZone(id: number): Promise<ShipState> {
  try {
    const admin = await authorize("shipping");
    await db.delete(schema.shippingZones).where(eq(schema.shippingZones.id, id));
    await audit(admin.id, "shipping.zone.delete", `Deleted delivery zone #${id}`, { type: "zone", id });
    revalidatePath("/admin/shipping");
    return { ok: "Zone deleted." };
  } catch (e) {
    return err(e);
  }
}

export async function deleteRate(id: number): Promise<ShipState> {
  try {
    const admin = await authorize("shipping");
    const [{ n }] = await db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.shippingRateId, id));
    await db.delete(schema.shippingRates).where(eq(schema.shippingRates.id, id));
    await audit(admin.id, "shipping.rate.delete", `Deleted delivery option #${id}${n ? ` (used by ${n} past orders; their records keep the option name)` : ""}`, { type: "rate", id });
    revalidatePath("/admin/shipping");
    return { ok: "Delivery option deleted." };
  } catch (e) {
    return err(e);
  }
}

export async function savePickup(_prev: ShipState, form: FormData): Promise<ShipState> {
  try {
    const admin = await authorize("shipping");
    const parsed = z
      .object({
        id: z.coerce.number().int().optional(),
        name: z.string().trim().min(3, "Enter the bus stop's name.").max(120),
        town: z.string().trim().min(2, "Enter the town or city.").max(80),
        postcode: z.string().trim().max(12).optional().default(""),
        directions: z.string().trim().max(300).optional().default(""),
        times: z.string().trim().max(200).optional().default(""),
      })
      .safeParse({ ...Object.fromEntries(form), id: form.get("id") || undefined });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const p = parsed.data;
    const price = parseMoney(form.get("price"));
    const freeOver = parseMoney(form.get("freeOver"));
    if (price === null || Number.isNaN(price)) return { error: "Enter the collection charge (0 for free)." };
    if (Number.isNaN(freeOver)) return { error: "The free-collection threshold must be an amount." };
    const values = { name: p.name, town: p.town, postcode: p.postcode.toUpperCase(), directions: p.directions, times: p.times, price, freeOver, active: form.get("active") === "on", sortOrder: Number(form.get("sortOrder")) || 0 };
    if (p.id) await db.update(schema.pickupPoints).set(values).where(eq(schema.pickupPoints.id, p.id));
    else await db.insert(schema.pickupPoints).values(values);
    await audit(admin.id, p.id ? "shipping.pickup.update" : "shipping.pickup.create", `${p.id ? "Updated" : "Added"} bus stop collection point “${p.name}, ${p.town}” at £${(price / 100).toFixed(2)}`, { type: "pickup", id: p.id ?? p.name });
    revalidatePath("/admin/shipping");
    return { ok: p.id ? "Collection point saved." : "Collection point added. Customers can choose it at checkout straight away." };
  } catch (e) {
    return err(e);
  }
}

export async function deletePickup(id: number): Promise<ShipState> {
  try {
    const admin = await authorize("shipping");
    const [{ n }] = await db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.pickupPointId, id));
    await db.delete(schema.pickupPoints).where(eq(schema.pickupPoints.id, id));
    await audit(admin.id, "shipping.pickup.delete", `Deleted bus stop collection point #${id}${n ? ` (used by ${n} past orders; their records keep the stop's details)` : ""}`, { type: "pickup", id });
    revalidatePath("/admin/shipping");
    return { ok: "Collection point deleted." };
  } catch (e) {
    return err(e);
  }
}
