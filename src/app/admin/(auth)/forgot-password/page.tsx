"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/lib/server/actions/auth";
import { FormMessage, SubmitButton, ActionForm } from "@/components/admin/form-bits";

export default function ForgotPasswordPage() {
  const [state, action] = useActionState(requestPasswordReset, undefined);
  return (
    <div>
      <h1 className="font-serif text-[34px] leading-tight">Forgot your password?</h1>
      <p className="mt-2 text-[14px] text-[#6b645a]">Enter your admin email and we&rsquo;ll send you a link to choose a new one.</p>
      <ActionForm action={action} state={state} className="mt-8 grid gap-5">
        <FormMessage state={state} />
        <div>
          <label htmlFor="email" className="adm-label">
            Email address
          </label>
          <input id="email" name="email" type="email" required autoComplete="username" className="adm-input" />
        </div>
        <SubmitButton className="adm-btn adm-btn-primary min-h-11" pending="Sending…">
          Send reset link
        </SubmitButton>
        <Link href="/admin/login" className="text-center text-[13px] text-[#6b645a] hover:text-[#16130f]">
          Back to sign in
        </Link>
      </ActionForm>
    </div>
  );
}
