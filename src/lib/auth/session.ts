import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { can, homeFor, type Permission, type Role } from "./permissions";
import { requestMeta } from "@/lib/server/request";
import { OWNER_EMAIL, sessionPasswordCurrent } from "./owner";

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-pj_admin" : "pj_admin";
const SHORT_SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours
const LONG_SESSION_MS = 30 * 24 * 60 * 60 * 1000; // "Remember me": 30 days

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export type AdminUser = { id: number; email: string; name: string; role: Role; sessionHash: string };

export async function createSession(adminId: number, remember: boolean) {
  const token = randomBytes(32).toString("base64url");
  const { ip, userAgent } = await requestMeta();
  const expiresAt = new Date(Date.now() + (remember ? LONG_SESSION_MS : SHORT_SESSION_MS));
  await db.insert(schema.adminSessions).values({ tokenHash: sha256(token), adminId, ip, userAgent, expiresAt });
  await db.delete(schema.adminSessions).where(lt(schema.adminSessions.expiresAt, new Date()));
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { expires: expiresAt } : {}), // without "remember me": a browser-session cookie
  });
}

/** The signed-in administrator for this request, or null. Server-side lookup on every request. */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const hash = sha256(token);
  const [row] = await db
    .select({ id: schema.admins.id, email: schema.admins.email, name: schema.admins.name, role: schema.admins.role, passwordHash: schema.admins.passwordHash, lastSeenAt: schema.adminSessions.lastSeenAt })
    .from(schema.adminSessions)
    .innerJoin(schema.admins, eq(schema.admins.id, schema.adminSessions.adminId))
    .where(and(eq(schema.adminSessions.tokenHash, hash), gt(schema.adminSessions.expiresAt, new Date()), eq(schema.admins.active, true)))
    .limit(1);
  if (!row) return null;
  // Only the owner signs in, and only while ADMIN_PASSWORD is still the one used at sign-in.
  if (row.email !== OWNER_EMAIL || !(await sessionPasswordCurrent(row.passwordHash))) return null;
  if (Date.now() - row.lastSeenAt.getTime() > 5 * 60 * 1000) {
    await db.update(schema.adminSessions).set({ lastSeenAt: new Date() }).where(eq(schema.adminSessions.tokenHash, hash));
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role, sessionHash: hash };
});

/** For admin pages: redirects to sign-in, or to the role's home when the permission is missing. */
export async function requireAdmin(permission?: Permission): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !can(admin.role, permission)) redirect(`${homeFor(admin.role)}?denied=${permission}`);
  return admin;
}

export class AuthError extends Error {}

/** For server actions and admin API routes: throws when not signed in or not permitted. */
export async function authorize(permission: Permission): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) throw new AuthError("Your session has ended. Please sign in again.");
  if (!can(admin.role, permission)) throw new AuthError("You don't have permission to do that.");
  return admin;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.adminSessions).where(eq(schema.adminSessions.tokenHash, sha256(token)));
  jar.delete(SESSION_COOKIE);
}
