"use client";

import { useActionState } from "react";
import { addCustomerNote, setCustomerStatus } from "@/lib/server/actions/customers";
import { FormMessage, SubmitButton, ActionForm } from "@/components/admin/form-bits";

export function CustomerNoteForm({ customerId }: { customerId: number }) {
  const [state, action] = useActionState(addCustomerNote, undefined);
  return (
    <ActionForm resetOnOk action={action} state={state} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="customerId" value={customerId} />
      <textarea name="body" className="adm-input min-h-[80px]" placeholder="Internal note: preferences, sizes, conversations… (never shown to the customer)" maxLength={2000} />
      <SubmitButton className="adm-btn adm-btn-secondary adm-btn-sm">Save note</SubmitButton>
    </ActionForm>
  );
}

export function CustomerStatusForm({ customerId, status }: { customerId: number; status: string }) {
  const [state, action] = useActionState(setCustomerStatus, undefined);
  return (
    <ActionForm action={action} state={state} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="customerId" value={customerId} />
      <input type="hidden" name="status" value={status === "blocked" ? "active" : "blocked"} />
      <SubmitButton className={`adm-btn ${status === "blocked" ? "adm-btn-secondary" : "adm-btn-danger"} adm-btn-sm`}>{status === "blocked" ? "Unblock customer" : "Block from online checkout"}</SubmitButton>
    </ActionForm>
  );
}
