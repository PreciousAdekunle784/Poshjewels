import "server-only";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";

/** Departments with their categories, for admin pickers. */
export async function categoryTree() {
  const rows = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.id));
  return rows.filter((r) => r.parentId === null).map((d) => ({ ...d, children: rows.filter((c) => c.parentId === d.id) }));
}

/** Escapes a value for CSV (and neutralises spreadsheet formula injection). */
export function csv(rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}
