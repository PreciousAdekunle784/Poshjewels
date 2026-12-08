"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";
import { parseMoney } from "@/lib/money";

export type CouponState = { error?: string; ok?: string } | undefined;

const optInt = z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int().min(1).max(1_000_000).nullable());

export async function saveCoupon(_prev: CouponState, form: FormData): Promise<CouponState> {
  let newId: number | null = null;
  try {
    const admin = await authorize("coupons");
    const base = z
      .object({
        id: z.coerce.number().int().optional(),
        code: z.string().trim().min(3, "Codes need at least 3 characters.").max(32).regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, dashes or underscores only."),
        description: z.string().trim().max(200).optional().default(""),
        type: z.enum(["percent", "fixed"]),
        startsAt: z.string().optional(),
        endsAt: z.string().optional(),
        usageLimit: optInt,
        perCustomerLimit: optInt,
      })
      .safeParse(Object.fromEntries(form));
    if (!base.success) return { error: base.error.issues[0].message };
    const c = base.data;
    let value: number;
    if (c.type === "percent") {
      value = Number(form.get("percent"));
      if (!Number.isInteger(value) || value < 1 || value > 100) return { error: "Percentage must be a whole number from 1 to 100." };
    } else {
      const v = parseMoney(form.get("amount"));
      if (v === null || Number.isNaN(v) || v <= 0) return { error: "Enter the fixed discount amount." };
      value = v;
    }
    const minOrder = parseMoney(form.get("minOrder"));
    const maxDiscount = parseMoney(form.get("maxDiscount"));
    if (Number.isNaN(minOrder) || Number.isNaN(maxDiscount)) return { error: "Amounts must be numbers, e.g. 50 or 49.99." };
    const startsAt = c.startsAt ? new Date(c.startsAt) : null;
    const endsAt = c.endsAt ? new Date(c.endsAt) : null;
    if (startsAt && endsAt && endsAt <= startsAt) return { error: "The expiry must be after the start." };
    const values = {
      code: c.code.toUpperCase(),
      description: c.description,
      type: c.type,
      value,
      startsAt,
      endsAt,
      minOrder,
      maxDiscount: c.type === "percent" ? maxDiscount : null,
      usageLimit: c.usageLimit,
      perCustomerLimit: c.perCustomerLimit,
      productIds: form.getAll("productIds").map(Number).filter(Boolean),
      categoryIds: form.getAll("categoryIds").map(Number).filter(Boolean),
      active: form.get("active") === "on",
      updatedAt: new Date(),
    };
    if (c.id) await db.update(schema.coupons).set(values).where(eq(schema.coupons.id, c.id));
    else newId = (await db.insert(schema.coupons).values(values).returning())[0].id;
    await audit(admin.id, c.id ? "coupon.update" : "coupon.create", `${c.id ? "Updated" : "Created"} coupon ${values.code}`, { type: "coupon", id: c.id ?? newId! });
    revalidatePath("/admin/coupons");
    if (c.id) revalidatePath(`/admin/coupons/${c.id}`);
    if (!newId) return { ok: "Coupon saved. It applies at checkout immediately." };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    if (e instanceof Error && /coupons_code_unique|duplicate key/.test(e.message + String((e as { cause?: unknown }).cause))) return { error: "That code already exists." };
    throw e;
  }
  redirect(`/admin/coupons/${newId}?created=1`);
}

export async function deleteCoupon(id: number): Promise<CouponState> {
  try {
    const admin = await authorize("coupons");
    const [{ n }] = await db.select({ n: count() }).from(schema.couponRedemptions).where(eq(schema.couponRedemptions.couponId, id));
    if (n > 0) {
      await db.update(schema.coupons).set({ active: false, updatedAt: new Date() }).where(eq(schema.coupons.id, id));
      await audit(admin.id, "coupon.disable", `Disabled coupon #${id} (it has been used, so it's kept for records)`, { type: "coupon", id });
      return { ok: "This code has been used, so it was disabled rather than deleted." };
    }
    await db.delete(schema.coupons).where(eq(schema.coupons.id, id));
    await audit(admin.id, "coupon.delete", `Deleted coupon #${id}`, { type: "coupon", id });
    return { ok: "Deleted." };
  } catch (e) {
    return { error: e instanceof AuthError ? e.message : "Couldn't delete." };
  }
}
