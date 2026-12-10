// Applies database migrations (drizzle/). Runs before `next dev` and `next build`.
// Uses DATABASE_URL (Supabase) when set, otherwise the local embedded database (.data/pglite).
import { databaseUrl, explain, poolConfig } from "../src/db/pg-config.mjs";

// Row Level Security on every table, with no policies: Supabase's public Data API (its anon and
// authenticated keys) can then read or change nothing. The website connects as the tables' owner,
// which RLS does not restrict. Runs on every deploy, so tables added later are covered too.
const LOCK_DOWN = `
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;`;

const url = databaseUrl();
if (url) {
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { migrate } = await import("drizzle-orm/node-postgres/migrator");
  let pool;
  try {
    pool = new Pool(poolConfig(url, 1));
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
    await pool.query(LOCK_DOWN);
    const host = new URL(url).hostname;
    console.log(`Database ready (${host}).`);
  } catch (err) {
    console.error(`\nCouldn't set up the database.\n  ${explain(err, url)}\n`);
    process.exitCode = 1;
  } finally {
    await pool?.end().catch(() => {});
  }
} else {
  if (process.env.VERCEL) {
    console.error("\nDATABASE_URL is not set on this Vercel project.\n  → Add your Supabase connection string (Supabase → Connect → Transaction pooler) in Vercel → Settings → Environment Variables as DATABASE_URL, then redeploy.\n");
    process.exit(1);
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  (await import("node:fs")).mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  await client.exec(LOCK_DOWN);
  await client.close();
  console.log(`Local database migrated (${dir}).`);
}
