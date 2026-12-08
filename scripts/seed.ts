/**
 * Seeds the store structure: the three departments and their categories (from the brand briefs),
 * with temporary category photography. Safe to run repeatedly: it does nothing once departments exist.
 *
 *   npm run db:seed             store structure only (runs automatically before every build)
 *   npm run db:seed -- --samples  ALSO imports the 26 development sample products, each flagged
 *                               "Sample" in the admin and on the storefront. For local testing and
 *                               previews only — remove them (Products → Delete all samples) before launch.
 */
import { count, eq } from "drizzle-orm";
import { openDb, schema } from "./script-db";
import { DEPARTMENTS, PRODUCTS } from "./sample-catalogue";

const withSamples = process.argv.includes("--samples");

async function main() {
  const { db, close } = await openDb();
  try {
    const [{ n }] = await db.select({ n: count() }).from(schema.categories);
    const catIds = new Map<string, number>();
    if (n === 0) {
      let order = 0;
      for (const d of DEPARTMENTS) {
        const [dept] = await db
          .insert(schema.categories)
          .values({ handle: d.handle, name: d.name, tagline: d.tagline, description: d.description, imageUrl: d.image.src ?? null, imageAlt: d.image.alt, imagePosition: d.image.position ?? null, sortOrder: order++ })
          .returning();
        let c = 0;
        for (const cat of d.categories) {
          const [row] = await db
            .insert(schema.categories)
            .values({ parentId: dept.id, handle: cat.handle, name: cat.name, description: cat.description, imageUrl: cat.image.src ?? null, imageAlt: cat.image.alt, imagePosition: cat.image.position ?? null, sortOrder: c++ })
            .returning();
          catIds.set(`${d.handle}/${cat.handle}`, row.id);
        }
      }
      console.log(`Seeded ${DEPARTMENTS.length} departments and ${catIds.size} categories.`);
    } else {
      const rows = await db.select().from(schema.categories);
      for (const r of rows.filter((r) => r.parentId)) {
        const parent = rows.find((p) => p.id === r.parentId);
        if (parent) catIds.set(`${parent.handle}/${r.handle}`, r.id);
      }
      console.log("Store structure already present.");
    }

    if (!withSamples) return;
    const [{ s }] = await db.select({ s: count() }).from(schema.products).where(eq(schema.products.isSample, true));
    if (s > 0) {
      console.log(`${s} sample products already present; skipped.`);
      return;
    }
    for (const p of PRODUCTS) {
      const categoryId = catIds.get(`${p.department}/${p.category}`);
      if (!categoryId) continue;
      const created = new Date(p.createdAt);
      const [prod] = await db
        .insert(schema.products)
        .values({
          handle: p.handle,
          title: p.title,
          description: p.description,
          details: p.details,
          specs: p.specs,
          options: p.options,
          categoryId,
          status: "published",
          newArrival: p.tags.includes("new"),
          featured: p.tags.includes("featured"),
          bestSeller: p.tags.includes("bestseller"),
          isSample: true,
          publishedAt: created,
          createdAt: created,
        })
        .returning();
      if (p.images.some((i) => i.src)) {
        await db.insert(schema.productImages).values(p.images.filter((i) => i.src).map((i, k) => ({ productId: prod.id, url: i.src!, alt: i.alt, position: i.position ?? null, sortOrder: k })));
      }
      let k = 0;
      for (const v of p.variants) {
        const regular = Math.round((v.compareAtPrice ?? v.price).amount * 100);
        const sale = v.compareAtPrice ? Math.round(v.price.amount * 100) : null;
        const stock = v.inStock ? 12 : 0;
        const [variant] = await db
          .insert(schema.productVariants)
          .values({ productId: prod.id, title: v.title, optionValues: v.options, sku: v.sku ?? null, price: regular, salePrice: sale, stock, sortOrder: k++ })
          .returning();
        await db.insert(schema.stockMovements).values({ variantId: variant.id, productId: prod.id, change: stock, stockAfter: stock, reason: "initial", note: "Sample product import" });
      }
    }
    console.log(`Imported ${PRODUCTS.length} SAMPLE products (flagged isSample).`);
  } finally {
    await close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
