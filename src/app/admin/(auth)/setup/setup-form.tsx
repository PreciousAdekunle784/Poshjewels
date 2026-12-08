"use client";

import { useActionState } from "react";
import { setupFirstAdmin } from "@/lib/server/actions/auth";
import { FormMessage, PasswordInput, SubmitButton, ActionForm } from "@/components/admin/form-bits";

export function SetupForm() {
  const [state, action] = useActionState(setupFirstAdmin, undefined);
  return (
    <ActionForm action={action} state={state} className="mt-8 grid gap-4">
      <FormMessage state={state} />
      <div>
        <label htmlFor="token" className="adm-label">
          Setup token
        </label>
        <PasswordInput id="token" name="token" autoComplete="off" />
        <p className="adm-hint">The value of ADMIN_SETUP_TOKEN.</p>
      </div>
      <div>
        <label htmlFor="name" className="adm-label">
          Your name
        </label>
        <input id="name" name="name" required className="adm-input" defaultValue={state?.fields?.name} autoComplete="name" />
      </div>
      <div>
        <label htmlFor="email" className="adm-label">
          Email address
        </label>
        <input id="email" name="email" type="email" required className="adm-input" defaultValue={state?.fields?.email} autoComplete="username" />
      </div>
      <div>
        <label htmlFor="password" className="adm-label">
          Password
        </label>
        <PasswordInput id="password" name="password" autoComplete="new-password" />
        <p className="adm-hint">At least 12 characters, mixing letters with numbers or symbols.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="adm-label">
          Confirm password
        </label>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" />
      </div>
      <SubmitButton className="adm-btn adm-btn-primary min-h-11" pending="Creating…">
        Create Super Admin
      </SubmitButton>
    </ActionForm>
  );
}
