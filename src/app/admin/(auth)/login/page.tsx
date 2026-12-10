import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/session";
import { adminPasswordProblem } from "@/lib/auth/owner";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; signedout?: string }> }) {
  if (await getAdmin()) redirect("/admin/dashboard");
  const sp = await searchParams;
  const problem = adminPasswordProblem();
  return (
    <div>
      <h1 className="font-serif text-[34px] leading-tight">Admin</h1>
      <p className="mt-1 text-[14px] text-[#6b645a]">POSH JEWELS store management</p>
      {problem && (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] leading-relaxed text-amber-900">
          {problem === "unset"
            ? "Admin sign-in is switched off until an admin password is added in Vercel (Settings → Environment Variables → ADMIN_PASSWORD), followed by a redeploy."
            : "The admin password saved in Vercel is too short. Use at least 10 characters, then redeploy."}
        </p>
      )}
      {sp.signedout && <p className="mt-6 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-[13.5px] text-neutral-700">You&rsquo;ve been signed out.</p>}
      <LoginForm next={sp.next ?? ""} />
    </div>
  );
}
