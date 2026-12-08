import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { db, schema } from "@/db";
import { getAdmin } from "@/lib/auth/session";
import { homeFor } from "@/lib/auth/permissions";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string; signedout?: string }> }) {
  const admin = await getAdmin();
  if (admin) redirect(homeFor(admin.role));
  const [{ n }] = await db.select({ n: count() }).from(schema.admins);
  const sp = await searchParams;
  return (
    <div>
      <h1 className="font-serif text-[34px] leading-tight">Sign in</h1>
      <p className="mt-1 text-[14px] text-[#6b645a]">Store administration</p>
      {n === 0 && (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-900">
          No administrator exists yet.{" "}
          <Link href="/admin/setup" className="font-medium underline">
            Set up the first account
          </Link>
          .
        </p>
      )}
      {sp.reset && <p className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13.5px] text-emerald-800">Your password has been changed. Sign in with your new password.</p>}
      {sp.signedout && <p className="mt-6 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-[13.5px] text-neutral-700">You&rsquo;ve been signed out.</p>}
      <LoginForm next={sp.next ?? ""} />
    </div>
  );
}
