"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authorize, AuthError, getAdmin } from "@/lib/auth/session";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { audit } from "@/lib/server/audit";
import { ROLES } from "@/lib/auth/permissions";

export type AdminState = { error?: string; ok?: string } | undefined;
const fail = (e: unknown): AdminState => ({ error: e instanceof AuthError ? e.message : e instanceof Error ? e.message : "Something went wrong." });

export async function createAdmin(_prev: AdminState, form: FormData): Promise<AdminState> {
  try {
    const me = await authorize("admins");
    const parsed = z
      .object({ name: z.string().trim().min(2).max(80), email: z.email().transform((e) => e.toLowerCase()), role: z.enum(["super_admin", "store_manager", "order_manager", "content_manager"]), password: z.string() })
      .safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: "Check the name, email and role." };
    const { name, email, role, password } = parsed.data;
    const problem = passwordProblem(password);
    if (problem) return { error: `Temporary password: ${problem}` };
    const [exists] = await db.select({ id: schema.admins.id }).from(schema.admins).where(eq(schema.admins.email, email));
    if (exists) return { error: "An administrator with that email already exists." };
    const [a] = await db.insert(schema.admins).values({ name, email, role, passwordHash: await hashPassword(password) }).returning();
    await audit(me.id, "admin.create", `Created ${ROLES[role].label} ${name} <${email}>`, { type: "admin", id: a.id });
    revalidatePath("/admin/administrators");
    return { ok: `${name} can now sign in at /admin/login with the temporary password. Ask them to change it under Password & sessions.` };
  } catch (e) {
    return fail(e);
  }
}

async function superAdminsLeft(excludingId: number) {
  const [{ n }] = await db.select({ n: count() }).from(schema.admins).where(and(eq(schema.admins.role, "super_admin"), eq(schema.admins.active, true), ne(schema.admins.id, excludingId)));
  return n;
}

export async function updateAdmin(_prev: AdminState, form: FormData): Promise<AdminState> {
  try {
    const me = await authorize("admins");
    const id = Number(form.get("id"));
    const role = String(form.get("role")) as keyof typeof ROLES;
    const active = form.get("active") === "on";
    if (!(role in ROLES)) return { error: "Choose a role." };
    const [target] = await db.select().from(schema.admins).where(eq(schema.admins.id, id));
    if (!target) return { error: "Administrator not found." };
    if (target.role === "super_admin" && (role !== "super_admin" || !active) && (await superAdminsLeft(id)) === 0) return { error: "There must always be at least one active Super Admin." };
    if (id === me.id && (!active || role !== "super_admin")) return { error: "You can't remove your own Super Admin access. Ask another Super Admin." };
    await db.update(schema.admins).set({ role, active, updatedAt: new Date() }).where(eq(schema.admins.id, id));
    if (!active) await db.delete(schema.adminSessions).where(eq(schema.adminSessions.adminId, id));
    await audit(me.id, "admin.update", `${target.name}: role ${ROLES[target.role].label} → ${ROLES[role].label}, ${active ? "active" : "disabled"}`, { type: "admin", id });
    revalidatePath("/admin/administrators");
    return { ok: "Saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function resetAdminPassword(_prev: AdminState, form: FormData): Promise<AdminState> {
  try {
    const me = await authorize("admins");
    const id = Number(form.get("id"));
    const password = String(form.get("password") ?? "");
    const problem = passwordProblem(password);
    if (problem) return { error: problem };
    await db.update(schema.admins).set({ passwordHash: await hashPassword(password), updatedAt: new Date() }).where(eq(schema.admins.id, id));
    await db.delete(schema.adminSessions).where(eq(schema.adminSessions.adminId, id));
    await audit(me.id, "admin.password_reset", `Set a new password for administrator #${id} (signed out everywhere)`, { type: "admin", id });
    revalidatePath("/admin/administrators");
    return { ok: "Password set and the administrator was signed out of all devices." };
  } catch (e) {
    return fail(e);
  }
}

/** Any signed-in admin: change their own password (requires the current one). */
export async function changeOwnPassword(_prev: AdminState, form: FormData): Promise<AdminState> {
  try {
    const me = await getAdmin();
    if (!me) return { error: "Please sign in again." };
    const [row] = await db.select().from(schema.admins).where(eq(schema.admins.id, me.id));
    if (!(await verifyPassword(String(form.get("current") ?? ""), row.passwordHash))) return { error: "Your current password is incorrect." };
    const next = String(form.get("password") ?? "");
    const problem = passwordProblem(next);
    if (problem) return { error: problem };
    if (next !== String(form.get("confirm") ?? "")) return { error: "The new passwords don't match." };
    await db.update(schema.admins).set({ passwordHash: await hashPassword(next), updatedAt: new Date() }).where(eq(schema.admins.id, me.id));
    await db.delete(schema.adminSessions).where(and(eq(schema.adminSessions.adminId, me.id), ne(schema.adminSessions.tokenHash, me.sessionHash)));
    await audit(me.id, "auth.password_change", "Changed own password (other sessions signed out)");
    return { ok: "Password changed. Your other devices have been signed out." };
  } catch (e) {
    return fail(e);
  }
}

export async function revokeSession(tokenHash: string): Promise<AdminState> {
  const me = await getAdmin();
  if (!me) return { error: "Please sign in again." };
  await db.delete(schema.adminSessions).where(and(eq(schema.adminSessions.tokenHash, tokenHash), eq(schema.adminSessions.adminId, me.id)));
  await audit(me.id, "auth.session_revoke", "Signed out a session");
  revalidatePath("/admin/settings/security");
  return { ok: "Signed out." };
}
