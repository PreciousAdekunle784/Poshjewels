"use client";

import { useActionState } from "react";
import { createAdmin, resetAdminPassword, updateAdmin } from "@/lib/server/actions/admins";
import { FormMessage, PasswordInput, SubmitButton, ActionForm } from "@/components/admin/form-bits";

type RoleOpt = { key: string; label: string };

export function CreateAdminForm({ roles }: { roles: RoleOpt[] }) {
  const [state, action] = useActionState(createAdmin, undefined);
  return (
    <ActionForm resetOnOk action={action} state={state} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <label><span className="adm-label">Name</span><input name="name" required className="adm-input" /></label>
      <label><span className="adm-label">Email</span><input name="email" type="email" required className="adm-input" /></label>
      <label><span className="adm-label">Role</span><select name="role" className="adm-input">{roles.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select></label>
      <div><label className="adm-label" htmlFor="newpw">Temporary password</label><PasswordInput id="newpw" name="password" autoComplete="new-password" /><p className="adm-hint">Share it privately; they should change it after signing in.</p></div>
      <div className="sm:col-span-2 sm:justify-self-end"><SubmitButton>Create administrator</SubmitButton></div>
    </ActionForm>
  );
}

export function EditAdminForm({ id, role, active, roles, isSelf }: { id: number; role: string; active: boolean; roles: RoleOpt[]; isSelf: boolean }) {
  const [state, action] = useActionState(updateAdmin, undefined);
  const [pwState, pwAction] = useActionState(resetAdminPassword, undefined);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ActionForm action={action} state={state} className="space-y-3">
        <FormMessage state={state} />
        <input type="hidden" name="id" value={id} />
        <label className="block"><span className="adm-label">Role</span><select name="role" defaultValue={role} className="adm-input" disabled={isSelf}>{roles.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select>{isSelf && <input type="hidden" name="role" value={role} />}</label>
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={active} disabled={isSelf} className="h-4 w-4 accent-[#16130f]" /> Account active</label>
        {isSelf && <input type="hidden" name="active" value="on" />}
        <SubmitButton className="adm-btn adm-btn-secondary adm-btn-sm" disabled={isSelf}>Save access</SubmitButton>
      </ActionForm>
      {!isSelf && (
        <ActionForm action={pwAction} state={pwState} className="space-y-3">
          <FormMessage state={pwState} />
          <input type="hidden" name="id" value={id} />
          <div><label className="adm-label" htmlFor={`pw-${id}`}>Set a new password</label><PasswordInput id={`pw-${id}`} name="password" autoComplete="new-password" /></div>
          <SubmitButton className="adm-btn adm-btn-secondary adm-btn-sm">Set password &amp; sign out</SubmitButton>
        </ActionForm>
      )}
    </div>
  );
}
