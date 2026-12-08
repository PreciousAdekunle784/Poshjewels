import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { db, schema } from "@/db";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Set up" };

/** One-time creation of the first Super Admin. Closed once any administrator exists. */
export default async function SetupPage() {
  const [{ n }] = await db.select({ n: count() }).from(schema.admins);
  if (n > 0) redirect("/admin/login");
  const locked = !process.env.ADMIN_SETUP_TOKEN || process.env.ADMIN_SETUP_TOKEN.length < 16;
  return (
    <div>
      <h1 className="font-serif text-[34px] leading-tight">Create the first administrator</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[#6b645a]">This account will be the Super Admin. It can add other administrators later. This page closes as soon as the account exists.</p>
      {locked ? (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] leading-relaxed text-amber-900">
          Setup is locked. Add an environment variable <code className="font-mono">ADMIN_SETUP_TOKEN</code> with a long random value (at least 16 characters), redeploy, then enter that value here.
        </p>
      ) : (
        <SetupForm />
      )}
    </div>
  );
}
