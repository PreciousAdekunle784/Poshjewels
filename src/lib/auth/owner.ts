import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { hashPassword, verifyPassword } from "./password";

/**
 * The store is run with one admin password, set as ADMIN_PASSWORD in the hosting environment
 * (Vercel → Settings → Environment Variables). Signing in with it opens the whole dashboard.
 * Changing the variable signs every open admin session out.
 */
export const OWNER_EMAIL = "owner";
export const MIN_ADMIN_PASSWORD = 10;

const configured = () => process.env.ADMIN_PASSWORD ?? "";

/** null when sign-in is possible; otherwise why it isn't. */
export function adminPasswordProblem(): "unset" | "short" | null {
  const p = configured();
  if (!p) return "unset";
  if (p.length < MIN_ADMIN_PASSWORD) return "short";
  return null;
}

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Constant-time comparison with ADMIN_PASSWORD. */
export function passwordMatches(input: string): boolean {
  if (adminPasswordProblem()) return false;
  return timingSafeEqual(digest(input), digest(configured()));
}

// The owner row keeps a salted hash of the password that was current at sign-in. Sessions are only
// valid while that hash still matches ADMIN_PASSWORD; the (slow) check is remembered per process.
const checked = new Map<string, boolean>();
export async function sessionPasswordCurrent(storedHash: string): Promise<boolean> {
  if (adminPasswordProblem()) return false;
  const key = `${storedHash}\0${digest(configured()).toString("hex")}`;
  let ok = checked.get(key);
  if (ok === undefined) {
    ok = await verifyPassword(configured(), storedHash).catch(() => false);
    if (checked.size > 20) checked.clear();
    checked.set(key, ok);
  }
  return ok;
}

/** The single owner account behind the password; created on first sign-in. */
export async function ensureOwner() {
  const [owner] = await db.select().from(schema.admins).where(eq(schema.admins.email, OWNER_EMAIL)).limit(1);
  if (!owner) {
    const [created] = await db
      .insert(schema.admins)
      .values({ email: OWNER_EMAIL, name: "Store owner", role: "super_admin", passwordHash: await hashPassword(configured()) })
      .returning();
    return created;
  }
  if (!(await sessionPasswordCurrent(owner.passwordHash)) || !owner.active || owner.role !== "super_admin") {
    // The password was changed in the environment: end the sessions opened with the old one.
    await db.delete(schema.adminSessions).where(eq(schema.adminSessions.adminId, owner.id));
    const [updated] = await db
      .update(schema.admins)
      .set({ passwordHash: await hashPassword(configured()), active: true, role: "super_admin", updatedAt: new Date() })
      .where(eq(schema.admins.id, owner.id))
      .returning();
    return updated;
  }
  return owner;
}
