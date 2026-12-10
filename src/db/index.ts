import "server-only";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import { mkdirSync } from "node:fs";
import * as schema from "./schema";
import { databaseUrl, poolConfig } from "./pg-config.mjs";

/**
 * The database. Production (Vercel): PostgreSQL on Supabase via DATABASE_URL. Local development and
 * tests without DATABASE_URL: an embedded PostgreSQL (PGlite) stored in .data/pglite, so the whole
 * store runs with no external service. Both speak the same SQL and use the same migrations.
 *
 * Created lazily (first query) and kept on globalThis, so hot reload never opens a second copy.
 */
export type DB = NodePgDatabase<typeof schema>;

function create(): DB {
  const url = databaseUrl();
  if (url) {
    const pool = new Pool(poolConfig(url, Number(process.env.DATABASE_POOL_MAX ?? 5)));
    pool.on("error", (e) => console.error("Database connection error:", e.message)); // idle-client errors must not crash the server
    return drizzlePg(pool, { schema });
  }
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add your Supabase connection string in Vercel → Settings → Environment Variables.");
  }
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  return drizzlePglite(client, { schema }) as unknown as DB;
}

const g = globalThis as unknown as { __pjDb?: DB };

export const db: DB = new Proxy({} as DB, {
  get(_target, prop) {
    const real = (g.__pjDb ??= create());
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
