"use client";

import { useActionState } from "react";
import { login } from "@/lib/server/actions/auth";
import { FormMessage, PasswordInput, SubmitButton, ActionForm } from "@/components/admin/form-bits";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <ActionForm action={action} state={state} className="mt-8 grid gap-5">
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next} />
      {/* Lets password managers file the password under the store's admin. */}
      <input type="text" name="username" value="POSH JEWELS admin" autoComplete="username" readOnly hidden />
      <div>
        <label htmlFor="password" className="adm-label">
          Password
        </label>
        <PasswordInput id="password" name="password" autoComplete="current-password" />
      </div>
      <label className="flex items-center gap-2 text-[13.5px] text-[#3b352d]">
        <input type="checkbox" name="remember" className="h-4 w-4 accent-[#16130f]" /> Keep me signed in for 30 days on this device
      </label>
      <SubmitButton className="adm-btn adm-btn-primary min-h-11" pending="Signing in…">
        Sign in
      </SubmitButton>
    </ActionForm>
  );
}
