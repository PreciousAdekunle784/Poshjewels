// Database connection for command-line scripts (outside Next.js). Mirrors src/db/index.ts.
import { mkdirSync } from "node:fs";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { databaseUrl, poolConfig } from "../src/db/pg-config.mjs";

export async function openDb() {
  const url = databaseUrl();
  if (url) {
    const pool = new Pool(poolConfig(url, 2));
    return { db: drizzlePg(pool, { schema }), close: () => pool.end() };
  }
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  return { db: drizzlePglite(client, { schema }) as unknown as NodePgDatabase<typeof schema>, close: () => client.close() };
}
export { schema };
