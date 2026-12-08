"use server";

import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";

export type CatState = { error?: string; ok?: string } | undefined;

const catSchema = z.object({
  id: z.coerce.number().int().optional(),
  parentId: z.coerce.number().int().optional(),
  name: z.string().trim().min(2, "Enter a name.").max(60),
  handle: z.string().trim().max(60).optional().default(""),
  tagline: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(400).optional().default(""),
  imageUrl: z.string().trim().max(1000).optional().default(""),
  imageAlt: z.string().trim().max(200).optional().default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  active: z.string().optional(),
});

const slug = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export async function saveCategory(_prev: CatState, form: FormData): Promise<CatState> {
  try {
    const admin = await authorize("products");
    const parsed = catSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const c = parsed.data;
    const values = { name: c.name, handle: slug(c.handle || c.name), tagline: c.tagline, description: c.description, imageUrl: c.imageUrl || null, imageAlt: c.imageAlt, sortOrder: c.sortOrder, active: c.active === "on" };
    if (!values.handle) return { error: "Enter a name that contains letters or numbers." };
    if (c.id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, c.id));
    else await db.insert(schema.categories).values({ ...values, parentId: c.parentId || null });
    await audit(admin.id, c.id ? "category.update" : "category.create", `${c.id ? "Updated" : "Created"} category “${c.name}”`, { type: "category", id: c.id ?? values.handle });
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    if (e instanceof Error && /categories_parent_handle_uq/.test(e.message + String((e as { cause?: unknown }).cause))) return { error: "Another category in this department already uses that name/handle." };
    throw e;
  }
}

export async function deleteCategory(id: number): Promise<CatState> {
  try {
    const admin = await authorize("products");
    const [{ n }] = await db.select({ n: count() }).from(schema.products).where(eq(schema.products.categoryId, id));
    if (n > 0) return { error: `This category has ${n} product(s). Move them to another category first.` };
    const [{ k }] = await db.select({ k: count() }).from(schema.categories).where(eq(schema.categories.parentId, id));
    if (k > 0) return { error: "Remove this department's categories first." };
    const [row] = await db.delete(schema.categories).where(eq(schema.categories.id, id)).returning();
    await audit(admin.id, "category.delete", `Deleted category “${row?.name}”`, { type: "category", id });
    revalidatePath("/", "layout");
    return { ok: "Deleted." };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    throw e;
  }
}
