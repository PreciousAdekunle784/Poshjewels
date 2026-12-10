import "server-only";
import { count, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";
import { databaseUrl, explain } from "@/db/pg-config.mjs";

/** Live database check for the admin. Never shows the connection string or password. */
export async function databaseStatus() {
  const url = databaseUrl();
  let host = "local development database";
  try {
    if (url) host = new URL(url).hostname;
  } catch {
    host = "invalid connection string";
  }
  const supabase = /supabase\.(com|co)$/.test(host);
  try {
    const started = performance.now();
    await db.execute(sql`select 1`);
    const ms = Math.round(performance.now() - started);
    const [[photos], size] = await Promise.all([
      db.select({ n: count(), bytes: sum(schema.media.bytes) }).from(schema.media),
      db.execute(sql`select pg_database_size(current_database())::bigint as bytes`).then((r) => Number((r.rows[0] as { bytes: string | number }).bytes)).catch(() => null),
    ]);
    return { ok: true as const, configured: Boolean(url), supabase, host, ms, photos: photos.n, photoBytes: Number(photos.bytes ?? 0), sizeBytes: size };
  } catch (e) {
    return { ok: false as const, configured: Boolean(url), supabase, host, error: explain(e, url) };
  }
}

export const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
