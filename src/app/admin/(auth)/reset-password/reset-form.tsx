"use client";

import { useActionState } from "react";
import { resetPassword } from "@/lib/server/actions/auth";
import { FormMessage, PasswordInput, SubmitButton, ActionForm } from "@/components/admin/form-bits";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, undefined);
  return (
    <ActionForm action={action} state={state} className="mt-8 grid gap-5">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className="adm-label">
          New password
        </label>
        <PasswordInput id="password" name="password" autoComplete="new-password" />
        <p className="adm-hint">At least 12 characters, mixing letters with numbers or symbols.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="adm-label">
          Confirm new password
        </label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" />
      </div>
      <SubmitButton className="adm-btn adm-btn-primary min-h-11" pending="Saving…">
        Save new password
      </SubmitButton>
    </ActionForm>
  );
}
