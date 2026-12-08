"use client";

import { useActionState } from "react";
import { verifyPaymentAction } from "@/lib/server/actions/payments";
import { FormMessage, SubmitButton, ActionForm } from "@/components/admin/form-bits";

export function VerifyForm({ paymentId }: { paymentId: number }) {
  const [state, action] = useActionState(verifyPaymentAction, undefined);
  return (
    <ActionForm action={action} state={state} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="paymentId" value={paymentId} />
      <SubmitButton className="adm-btn adm-btn-secondary w-full" pending="Checking with Flutterwave…">Verify with Flutterwave</SubmitButton>
    </ActionForm>
  );
}
