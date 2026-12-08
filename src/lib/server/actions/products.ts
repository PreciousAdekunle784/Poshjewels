"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";

export type ActionState = { error?: string; ok?: string } | undefined;

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "product";

const money = z.number().int().min(0).max(100_000_00);
const variantSchema = z.object({
  id: z.number().int().positive().nullable(),
  optionValues: z.record(z.string(), z.string()),
  sku: z.string().trim().max(64).nullable(),
  price: money,
  salePrice: money.nullable(),
  stock: z.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.number().int().min(0).max(100_000),
  active: z.boolean(),
});
const productSchema = z.object({
  id: z.number().int().positive().nullable(),
  title: z.string().trim().min(2, "Give the product a name.").max(160),
  handle: z.string().trim().max(90).optional().default(""),
  description: z.string().trim().max(5000),
  details: z.array(z.string().trim().max(200)).max(20),
  specs: z.array(z.object({ label: z.string().trim().max(60), value: z.string().trim().max(200) })).max(30),
  categoryId: z.number().int().positive("Choose a category."),
  status: z.enum(["draft", "published", "archived"]),
  featured: z.boolean(),
  newArrival: z.boolean(),
  bestSeller: z.boolean(),
  options: z.array(z.object({ name: z.string().trim().min(1).max(40), values: z.array(z.string().trim().min(1).max(60)).min(1).max(40) })).max(4),
  images: z.array(z.object({ url: z.string().trim().min(1).max(1000), alt: z.string().trim().max(200), position: z.string().trim().max(30).nullable() })).max(15),
  variants: z.array(variantSchema).min(1, "Add at least one variant.").max(200),
});
export type ProductPayload = z.infer<typeof productSchema>;

const guard = async <T,>(fn: () => Promise<T>): Promise<T | { error: string }> => {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
    const msg = e instanceof Error ? e.message : "Something went wrong.";
    if (/duplicate key.*sku/i.test(msg) || /product_variants_sku_unique/.test(msg)) return { error: "Each SKU must be unique: another variant already uses one of these SKUs." };
    if (/variant_sale_lt_price/.test(msg)) return { error: "A discounted price must be lower than the regular price." };
    console.error(e);
    return { error: msg.length < 200 ? msg : "Something went wrong saving the product." };
  }
};

const variantTitle = (ov: Record<string, string>, options: { name: string }[]) => options.map((o) => ov[o.name]).filter(Boolean).join(" / ") || "Default";

export async function saveProduct(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await guard(async () => {
    const admin = await authorize("products");
    let raw: unknown;
    try {
      raw = JSON.parse(String(form.get("payload") ?? ""));
    } catch {
      return { error: "The form couldn't be read. Please reload and try again." };
    }
    const parsed = productSchema.safeParse(raw);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const p = parsed.data;
    // Variants must match the options exactly, with no duplicate combinations.
    const keys = new Set<string>();
    for (const v of p.variants) {
      for (const o of p.options) if (!v.optionValues[o.name] || !o.values.includes(v.optionValues[o.name])) return { error: "Variants don't match the options. Use “Regenerate variants”." };
      const k = p.options.map((o) => v.optionValues[o.name]).join("|");
      if (keys.has(k)) return { error: `Two variants have the same options (${k || "default"}).` };
      keys.add(k);
      if (v.salePrice !== null && v.salePrice >= v.price) return { error: "A discounted price must be lower than the regular price." };
    }
    if (!p.options.length && p.variants.length !== 1) return { error: "A product without options has exactly one variant." };
    const [cat] = await db.select().from(schema.categories).where(eq(schema.categories.id, p.categoryId));
    if (!cat || cat.parentId === null) return { error: "Choose a category (not a whole department)." };

    let handle = slug(p.handle || p.title);
    for (let i = 2; ; i++) {
      const [clash] = await db.select({ id: schema.products.id }).from(schema.products).where(and(eq(schema.products.handle, handle), p.id ? ne(schema.products.id, p.id) : undefined));
      if (!clash) break;
      handle = `${slug(p.handle || p.title)}-${i}`;
    }

    const id = await db.transaction(async (tx) => {
      const now = new Date();
      const values = {
        title: p.title,
        handle,
        description: p.description,
        details: p.details.filter(Boolean),
        specs: p.specs.filter((s) => s.label && s.value),
        options: p.options,
        categoryId: p.categoryId,
        status: p.status,
        featured: p.featured,
        newArrival: p.newArrival,
        bestSeller: p.bestSeller,
        updatedAt: now,
      };
      let productId = p.id;
      let wasPublished = false;
      if (productId) {
        const [existing] = await tx.select().from(schema.products).where(eq(schema.products.id, productId)).for("update");
        if (!existing) throw new Error("This product no longer exists.");
        wasPublished = existing.status === "published";
        await tx
          .update(schema.products)
          .set({ ...values, publishedAt: p.status === "published" && !existing.publishedAt ? now : existing.publishedAt })
          .where(eq(schema.products.id, productId));
      } else {
        const [created] = await tx.insert(schema.products).values({ ...values, publishedAt: p.status === "published" ? now : null }).returning();
        productId = created.id;
      }
      void wasPublished;

      await tx.delete(schema.productImages).where(eq(schema.productImages.productId, productId));
      if (p.images.length) await tx.insert(schema.productImages).values(p.images.map((im, i) => ({ productId: productId!, url: im.url, alt: im.alt, position: im.position, sortOrder: i })));

      const existing = await tx.select().from(schema.productVariants).where(eq(schema.productVariants.productId, productId));
      const keepIds = new Set(p.variants.map((v) => v.id).filter(Boolean) as number[]);
      for (const old of existing.filter((e) => !keepIds.has(e.id))) {
        const [{ n }] = await tx.select({ n: count() }).from(schema.orderItems).where(eq(schema.orderItems.variantId, old.id));
        if (old.reserved > 0) throw new Error(`“${old.title}” is held in a customer's checkout right now and can't be removed. Deactivate it instead.`);
        if (n > 0) await tx.update(schema.productVariants).set({ active: false, sku: null, updatedAt: now }).where(eq(schema.productVariants.id, old.id));
        else {
          await tx.update(schema.stockMovements).set({ variantId: null }).where(eq(schema.stockMovements.variantId, old.id));
          await tx.delete(schema.productVariants).where(eq(schema.productVariants.id, old.id));
        }
      }
      for (const [i, v] of p.variants.entries()) {
        const row = { title: variantTitle(v.optionValues, p.options), optionValues: v.optionValues, sku: v.sku || null, price: v.price, salePrice: v.salePrice, lowStockThreshold: v.lowStockThreshold, active: v.active, sortOrder: i, updatedAt: now };
        if (v.id && existing.some((e) => e.id === v.id)) {
          const old = existing.find((e) => e.id === v.id)!;
          await tx.update(schema.productVariants).set(row).where(eq(schema.productVariants.id, v.id));
          if (v.stock !== old.stock) {
            if (v.stock < old.reserved) throw new Error(`“${row.title}”: ${old.reserved} are held by customers checking out, so stock can't go below that.`);
            await tx.update(schema.productVariants).set({ stock: v.stock }).where(eq(schema.productVariants.id, v.id));
            await tx.insert(schema.stockMovements).values({ variantId: v.id, productId, change: v.stock - old.stock, stockAfter: v.stock, reason: "manual_set", adminId: admin.id, note: "Edited in product form" });
          }
        } else {
          const [nv] = await tx.insert(schema.productVariants).values({ ...row, productId, stock: v.stock }).returning();
          await tx.insert(schema.stockMovements).values({ variantId: nv.id, productId, change: v.stock, stockAfter: v.stock, reason: "initial", adminId: admin.id });
        }
      }
      return productId;
    });

    await audit(admin.id, p.id ? "product.update" : "product.create", `${p.id ? "Updated" : "Created"} product “${p.title}” (${p.status})`, { type: "product", id });
    revalidatePath("/", "layout");
    if (!p.id) redirect(`/admin/products/${id}?created=1`);
    return { ok: "Saved. Changes are live on the website." };
  });
  return res as ActionState;
}

export async function setProductStatus(ids: number[], status: "draft" | "published" | "archived") {
  return guard(async () => {
    const admin = await authorize("products");
    if (!ids.length) return { error: "Select at least one product." };
    const now = new Date();
    await db.update(schema.products).set({ status, updatedAt: now }).where(inArray(schema.products.id, ids));
    if (status === "published") {
      const rows = await db.select({ id: schema.products.id, publishedAt: schema.products.publishedAt }).from(schema.products).where(inArray(schema.products.id, ids));
      const first = rows.filter((r) => !r.publishedAt).map((r) => r.id);
      if (first.length) await db.update(schema.products).set({ publishedAt: now }).where(inArray(schema.products.id, first));
    }
    await audit(admin.id, "product.status", `Set ${ids.length} product(s) to ${status}`, { type: "product", id: ids.join(",") });
    revalidatePath("/", "layout");
    return { ok: `${ids.length} product${ids.length === 1 ? "" : "s"} ${status === "published" ? "published" : status === "draft" ? "unpublished" : "archived"}.` };
  });
}

/** Deletes products that have never been ordered; ordered products are archived instead (order history keeps them). */
export async function deleteProducts(ids: number[]) {
  return guard(async () => {
    const admin = await authorize("products");
    let deleted = 0, archived = 0;
    for (const id of ids) {
      const [{ n }] = await db.select({ n: count() }).from(schema.orderItems).where(eq(schema.orderItems.productId, id));
      const [{ r }] = await db.select({ r: count() }).from(schema.productVariants).where(and(eq(schema.productVariants.productId, id), ne(schema.productVariants.reserved, 0)));
      if (n > 0 || r > 0) {
        await db.update(schema.products).set({ status: "archived", updatedAt: new Date() }).where(eq(schema.products.id, id));
        archived++;
      } else {
        await db.transaction(async (tx) => {
          await tx.update(schema.stockMovements).set({ productId: null, variantId: null }).where(eq(schema.stockMovements.productId, id));
          await tx.delete(schema.products).where(eq(schema.products.id, id));
        });
        deleted++;
      }
    }
    await audit(admin.id, "product.delete", `Deleted ${deleted} and archived ${archived} product(s)`, { type: "product", id: ids.join(",") });
    revalidatePath("/", "layout");
    return { ok: [deleted && `${deleted} deleted`, archived && `${archived} archived (they have orders, so they're kept for your records)`].filter(Boolean).join("; ") + "." };
  });
}

export async function duplicateProduct(id: number) {
  const res = await guard(async () => {
    const admin = await authorize("products");
    const [p] = await db.select().from(schema.products).where(eq(schema.products.id, id));
    if (!p) return { error: "Product not found." };
    const [variants, images] = await Promise.all([
      db.select().from(schema.productVariants).where(and(eq(schema.productVariants.productId, id), eq(schema.productVariants.active, true))),
      db.select().from(schema.productImages).where(eq(schema.productImages.productId, id)),
    ]);
    const newId = await db.transaction(async (tx) => {
      let handle = `${p.handle}-copy`;
      for (let i = 2; (await tx.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.handle, handle))).length; i++) handle = `${p.handle}-copy-${i}`;
      const [np] = await tx
        .insert(schema.products)
        .values({ ...p, id: undefined, handle, title: `${p.title} (copy)`, status: "draft", isSample: false, publishedAt: null, createdAt: new Date(), updatedAt: new Date() })
        .returning();
      if (images.length) await tx.insert(schema.productImages).values(images.map((im) => ({ ...im, id: undefined, productId: np.id })));
      for (const v of variants) await tx.insert(schema.productVariants).values({ ...v, id: undefined, productId: np.id, sku: null, stock: 0, reserved: 0, createdAt: new Date(), updatedAt: new Date() });
      return np.id;
    });
    await audit(admin.id, "product.duplicate", `Duplicated “${p.title}”`, { type: "product", id: newId });
    redirect(`/admin/products/${newId}?duplicated=1`);
  });
  return res as { error: string } | undefined;
}

export async function deleteAllSamples() {
  return guard(async () => {
    await authorize("products");
    const rows = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.isSample, true));
    if (!rows.length) return { ok: "There are no sample products." };
    return deleteProducts(rows.map((r) => r.id));
  });
}
