"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { adjustStock } from "@/lib/server/inventory";
import { audit } from "@/lib/server/audit";
import { lowStockAlert } from "@/lib/server/orders";

export type InvState = { error?: string; ok?: string } | undefined;

const adjustSchema = z.object({
  variantId: z.coerce.number().int().positive(),
  mode: z.enum(["increase", "decrease", "set"]),
  amount: z.coerce.number().int().min(0).max(1_000_000),
  note: z.string().trim().max(200).optional().default(""),
});

export async function adjustStockAction(_prev: InvState, form: FormData): Promise<InvState> {
  try {
    const admin = await authorize("inventory");
    const parsed = adjustSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: "Enter a whole number." };
    const { variantId, mode, amount, note } = parsed.data;
    if (mode !== "set" && amount === 0) return { error: "Enter an amount greater than 0." };
    const r = await adjustStock(variantId, mode, amount, admin.id, note || null);
    await audit(admin.id, "inventory.adjust", `Stock ${mode} ${amount} on variant #${variantId} (${r.before} → ${r.after})${note ? `: ${note}` : ""}`, { type: "variant", id: variantId });
    if (r.after < r.before) await lowStockAlert([r.productId]);
    revalidatePath("/", "layout");
    return { ok: `Stock updated: ${r.before} → ${r.after}.` };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    return { error: e instanceof Error ? e.message : "Couldn't update stock." };
  }
}

export async function setThresholdAction(_prev: InvState, form: FormData): Promise<InvState> {
  try {
    const admin = await authorize("inventory");
    const variantId = Number(form.get("variantId"));
    const threshold = Number(form.get("threshold"));
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100000) return { error: "Enter a whole number." };
    await db.update(schema.productVariants).set({ lowStockThreshold: threshold, updatedAt: new Date() }).where(eq(schema.productVariants.id, variantId));
    await audit(admin.id, "inventory.threshold", `Low-stock threshold set to ${threshold} on variant #${variantId}`, { type: "variant", id: variantId });
    revalidatePath("/admin/inventory");
    return { ok: "Threshold saved." };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    return { error: "Couldn't save the threshold." };
  }
}
