"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";
import { requestMeta } from "@/lib/server/request";

export type ReviewState = { error?: string; ok?: string } | undefined;

const reviewSchema = z.object({
  productId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Enter your name.").max(60),
  email: z.email("Enter a valid email (it isn't published).").transform((e) => e.toLowerCase()),
  rating: z.coerce.number().int().min(1, "Choose a star rating.").max(5),
  title: z.string().trim().max(100).optional().default(""),
  body: z.string().trim().min(10, "Tell us a little more (at least 10 characters).").max(2000),
  website: z.string().max(0).optional(), // honeypot: real visitors leave it empty
});

/** Public review submission. Goes to moderation; nothing is published automatically. */
export async function submitReview(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const r = parsed.data;
  const [product] = await db.select({ id: schema.products.id, status: schema.products.status }).from(schema.products).where(eq(schema.products.id, r.productId));
  if (!product || product.status !== "published") return { error: "This product isn't available for reviews." };
  const [{ dup }] = await db.select({ dup: count() }).from(schema.reviews).where(and(eq(schema.reviews.productId, r.productId), eq(schema.reviews.email, r.email), inArray(schema.reviews.status, ["pending", "approved"])));
  if (dup > 0) return { error: "You've already reviewed this piece. Thank you!" };
  const [{ recent }] = await db.select({ recent: count() }).from(schema.reviews).where(and(eq(schema.reviews.email, r.email), gte(schema.reviews.createdAt, new Date(Date.now() - 3600000))));
  if (recent >= 5) return { error: "Please try again later." };
  const [{ bought }] = await db
    .select({ bought: count() })
    .from(schema.orderItems)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
    .where(and(eq(schema.orderItems.productId, r.productId), eq(schema.orders.email, r.email), inArray(schema.orders.paymentStatus, ["paid", "partially_refunded"])));
  await db.insert(schema.reviews).values({ productId: r.productId, name: r.name, email: r.email, rating: r.rating, title: r.title, body: r.body, verifiedPurchase: bought > 0 });
  void requestMeta;
  return { ok: "Thank you! Your review will appear once it has been checked." };
}

export async function moderateReview(ids: number[], decision: "approved" | "rejected" | "delete"): Promise<ReviewState> {
  try {
    const admin = await authorize("reviews");
    if (!ids.length) return { error: "Select a review." };
    if (decision === "delete") await db.delete(schema.reviews).where(inArray(schema.reviews.id, ids));
    else await db.update(schema.reviews).set({ status: decision, moderatedBy: admin.id, moderatedAt: new Date() }).where(inArray(schema.reviews.id, ids));
    await audit(admin.id, `review.${decision}`, `${decision === "delete" ? "Deleted" : decision === "approved" ? "Approved" : "Rejected"} ${ids.length} review(s)`, { type: "review", id: ids.join(",") });
    revalidatePath("/", "layout");
    return { ok: "Done." };
  } catch (e) {
    return { error: e instanceof AuthError ? e.message : "Couldn't update." };
  }
}

/** Approved reviews and rating summary for a product page. */
export async function productReviewSummary(productId: number) {
  const rows = await db.select().from(schema.reviews).where(and(eq(schema.reviews.productId, productId), eq(schema.reviews.status, "approved"))).orderBy(sql`${schema.reviews.createdAt} desc`).limit(50);
  const avg = rows.length ? rows.reduce((n, r) => n + r.rating, 0) / rows.length : null;
  return { reviews: rows.map((r) => ({ id: r.id, name: r.name, rating: r.rating, title: r.title, body: r.body, verified: r.verifiedPurchase, date: r.createdAt.toISOString() })), average: avg, count: rows.length };
}
