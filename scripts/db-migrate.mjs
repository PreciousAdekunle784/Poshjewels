// Applies database migrations (drizzle/). Runs before `next dev` and `next build`.
// Uses DATABASE_URL (Neon/Postgres) when set, otherwise the local embedded database (.data/pglite).
const url = process.env.DATABASE_URL;
if (url) {
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { migrate } = await import("drizzle-orm/node-postgres/migrator");
  const pool = new Pool({ connectionString: url, max: 1 });
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  await pool.end();
  console.log("Database migrated (DATABASE_URL).");
} else {
  if (process.env.VERCEL) {
    console.error("DATABASE_URL is not set on this Vercel project. Connect Neon (Storage → Neon) and redeploy.");
    process.exit(1);
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  (await import("node:fs")).mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  await client.close();
  console.log(`Local database migrated (${dir}).`);
}
