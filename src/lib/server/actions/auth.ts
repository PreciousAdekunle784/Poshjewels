"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { and, count, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, getAdmin, sha256 } from "@/lib/auth/session";
import { homeFor } from "@/lib/auth/permissions";
import { requestMeta, siteUrl } from "@/lib/server/request";
import { audit } from "@/lib/server/audit";
import { emailConfigured, sendTemplate } from "@/lib/server/email";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_EMAIL = 5;
const MAX_PER_IP = 20;
// A real hash for a password nobody has, so unknown emails take as long as known ones.
const DUMMY_HASH = "scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA$" + "A".repeat(86);

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const remember = form.get("remember") === "on";
  if (!email || !password) return { error: "Enter your email and password.", fields: { email } };

  const { ip } = await requestMeta();
  const since = new Date(Date.now() - WINDOW_MS);
  const [byEmail] = await db.select({ n: count() }).from(schema.loginAttempts).where(and(eq(schema.loginAttempts.email, email), eq(schema.loginAttempts.success, false), gt(schema.loginAttempts.createdAt, since)));
  const [byIp] = ip ? await db.select({ n: count() }).from(schema.loginAttempts).where(and(eq(schema.loginAttempts.ip, ip), eq(schema.loginAttempts.success, false), gt(schema.loginAttempts.createdAt, since))) : [{ n: 0 }];
  if (byEmail.n >= MAX_PER_EMAIL || byIp.n >= MAX_PER_IP) {
    return { error: "Too many unsuccessful attempts. For your security, sign-in is paused for 15 minutes.", fields: { email } };
  }

  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.email, email)).limit(1);
  const valid = await verifyPassword(password, admin?.passwordHash ?? DUMMY_HASH);
  const ok = Boolean(admin && admin.active && valid);
  await db.insert(schema.loginAttempts).values({ email, ip, success: ok });
  if (!ok || !admin) return { error: admin && !admin.active && valid ? "This account has been disabled. Contact a super admin." : "The email or password is incorrect.", fields: { email } };

  await createSession(admin.id, remember);
  await db.update(schema.admins).set({ lastLoginAt: new Date() }).where(eq(schema.admins.id, admin.id));
  await audit(admin.id, "auth.login", `${admin.name} signed in`);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/admin/") && !next.startsWith("//") ? next : homeFor(admin.role));
}

export async function logout() {
  const admin = await getAdmin();
  await destroySession();
  if (admin) await audit(admin.id, "auth.logout", `${admin.name} signed out`);
  redirect("/admin/login?signedout=1");
}

const setupSchema = z.object({
  token: z.string().min(1),
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.email("Enter a valid email.").transform((e) => e.toLowerCase()),
  password: z.string(),
});

/** One-time creation of the first Super Admin. Requires ADMIN_SETUP_TOKEN and an empty admins table. */
export async function setupFirstAdmin(_prev: FormState, form: FormData): Promise<FormState> {
  const expected = process.env.ADMIN_SETUP_TOKEN;
  if (!expected || expected.length < 16) return { error: "Setup is locked. Set ADMIN_SETUP_TOKEN (at least 16 characters) in the environment first." };
  const parsed = setupSchema.safeParse(Object.fromEntries(form));
  const fields = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const { token, name, email, password } = parsed.data;
  if (sha256(token) !== sha256(expected)) return { error: "The setup token is incorrect.", fields };
  const problem = passwordProblem(password);
  if (problem) return { error: problem, fields };
  if (password !== String(form.get("confirm") ?? "")) return { error: "The passwords don't match.", fields };

  const created = await db.transaction(async (tx) => {
    const [{ n }] = await tx.select({ n: count() }).from(schema.admins);
    if (n > 0) return null;
    const [a] = await tx.insert(schema.admins).values({ email, name, role: "super_admin", passwordHash: await hashPassword(password) }).returning();
    return a;
  });
  if (!created) return { error: "An administrator already exists. Sign in instead." };
  await createSession(created.id, false);
  await audit(created.id, "admin.setup", `${name} created the first Super Admin account`, { type: "admin", id: created.id });
  redirect("/admin/dashboard?welcome=1");
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const generic = { ok: "If that email belongs to an administrator, a reset link is on its way. It expires in one hour." };
  if (!email) return { error: "Enter your email address." };
  if (!emailConfigured()) return { error: "Email isn't set up for this store yet, so reset links can't be sent. Ask a Super Admin to set a new password for you." };
  const [admin] = await db.select().from(schema.admins).where(and(eq(schema.admins.email, email), eq(schema.admins.active, true))).limit(1);
  if (admin) {
    const token = randomBytes(32).toString("base64url");
    await db.insert(schema.passwordResets).values({ tokenHash: sha256(token), adminId: admin.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
    const link = `${siteUrl()}/admin/reset-password?token=${token}`;
    await sendTemplate("password_reset", admin.email, { email: admin.email, reset_link: link }, { button: { label: "Choose a new password", href: link } });
  }
  return generic;
}

export async function resetPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (password !== String(form.get("confirm") ?? "")) return { error: "The passwords don't match." };
  const [row] = await db
    .select()
    .from(schema.passwordResets)
    .where(and(eq(schema.passwordResets.tokenHash, sha256(token)), isNull(schema.passwordResets.usedAt), gt(schema.passwordResets.expiresAt, new Date())))
    .limit(1);
  if (!row) return { error: "This reset link is invalid or has expired. Request a new one." };
  await db.transaction(async (tx) => {
    await tx.update(schema.passwordResets).set({ usedAt: new Date() }).where(eq(schema.passwordResets.tokenHash, row.tokenHash));
    await tx.update(schema.admins).set({ passwordHash: await hashPassword(password), updatedAt: new Date() }).where(eq(schema.admins.id, row.adminId));
    await tx.delete(schema.adminSessions).where(eq(schema.adminSessions.adminId, row.adminId)); // sign out everywhere
  });
  await audit(row.adminId, "auth.password_reset", "Password reset via email link", { type: "admin", id: row.adminId });
  redirect("/admin/login?reset=1");
}
