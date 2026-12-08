import type { Metadata } from "next";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <div>
      <h1 className="font-serif text-[34px] leading-tight">Choose a new password</h1>
      <p className="mt-2 text-[14px] text-[#6b645a]">You&rsquo;ll be signed out of every other device.</p>
      <ResetForm token={token} />
    </div>
  );
}
