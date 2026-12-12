"use server";

import { redirect } from "next/navigation";
import { and, count, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { createSession, destroySession, getAdmin } from "@/lib/auth/session";
import { OWNER_EMAIL, adminPasswordProblem, ensureOwner, passwordMatches } from "@/lib/auth/owner";
import { requestMeta } from "@/lib/server/request";
import { audit } from "@/lib/server/audit";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 10; // wrong passwords from one address per 15 minutes
const MAX_TOTAL = 100; // wrong passwords from everywhere per 15 minutes

/** Sign in with the admin password (ADMIN_PASSWORD). */
export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  const remember = form.get("remember") === "on";
  const problem = adminPasswordProblem();
  if (problem === "unset") return { error: "Admin sign-in is switched off until an admin password (ADMIN_PASSWORD) is added in Vercel." };
  if (problem === "short") return { error: "The admin password saved in Vercel is too short. Use at least 10 characters there, then redeploy." };
  if (!password) return { error: "Enter the admin password." };

  try {
    await checkAndSignIn(password, remember);
  } catch (e) {
    if (e instanceof SignInRefused) return { error: e.message };
    console.error("Admin sign-in failed:", e);
    return { error: "Signing in failed because the website couldn't use its database. Reload this page: it shows what's wrong and how to fix it." };
  }
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/admin/") && !next.startsWith("//") ? next : "/admin/dashboard");
}

class SignInRefused extends Error {}

async function checkAndSignIn(password: string, remember: boolean) {
  const { ip } = await requestMeta();
  const since = new Date(Date.now() - WINDOW_MS);
  const failed = and(eq(schema.loginAttempts.success, false), gt(schema.loginAttempts.createdAt, since));
  const [[byIp], [total]] = await Promise.all([
    ip ? db.select({ n: count() }).from(schema.loginAttempts).where(and(failed, eq(schema.loginAttempts.ip, ip))) : Promise.resolve([{ n: 0 }]),
    db.select({ n: count() }).from(schema.loginAttempts).where(failed),
  ]);
  if (byIp.n >= MAX_PER_IP || total.n >= MAX_TOTAL) {
    throw new SignInRefused("Too many wrong passwords. For your security, sign-in is paused for 15 minutes.");
  }

  const ok = passwordMatches(password);
  await db.insert(schema.loginAttempts).values({ email: OWNER_EMAIL, ip, success: ok });
  if (!ok) throw new SignInRefused("That password isn't right. Check it and try again.");

  const owner = await ensureOwner();
  await createSession(owner.id, remember);
  await db.update(schema.admins).set({ lastLoginAt: new Date() }).where(eq(schema.admins.id, owner.id));
  await audit(owner.id, "auth.login", "Signed in");
}

export async function logout() {
  const admin = await getAdmin();
  await destroySession();
  if (admin) await audit(admin.id, "auth.logout", "Signed out");
  redirect("/admin/login?signedout=1");
}
