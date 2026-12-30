"use client";

import { useActionState, useState } from "react";
import { addNoteAction, manualPaymentAction, refundAction, updateStatusAction } from "@/lib/server/actions/orders";
import { FormMessage, SubmitButton, ActionForm } from "@/components/admin/form-bits";
import { fulfilmentLabel } from "@/lib/address";

export function StatusForm({ orderId, next, paid, refunded, carrier, tracking, trackingUrl, collection = false }: { orderId: number; next: string[]; paid: boolean; refunded?: boolean; carrier: string; tracking: string; trackingUrl: string; collection?: boolean }) {
  const [state, action] = useActionState(updateStatusAction, undefined);
  const [status, setStatus] = useState((paid ? next.find((n) => n !== "cancelled") : next.find((n) => n === "cancelled")) ?? next[0] ?? "");
  if (!next.length) return <p className="text-[13.5px] text-neutral-500">This order is complete; no further status changes.</p>;
  return (
    <ActionForm action={action} state={state} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="orderId" value={orderId} />
      <label className="block">
        <span className="adm-label">Change status to</span>
        <select name="status" className="adm-input" value={status} onChange={(e) => setStatus(e.target.value)}>
          {next.map((n) => (
            <option key={n} value={n} disabled={!paid && n !== "cancelled"}>
              {fulfilmentLabel(n, collection)}
              {!paid && n !== "cancelled" ? (refunded ? " (order refunded)" : " (needs payment)") : ""}
            </option>
          ))}
        </select>
      </label>
      {status === "shipped" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <label><span className="adm-label">Carrier</span><input name="carrier" defaultValue={carrier} className="adm-input" placeholder="e.g. Royal Mail, DHL, GIG" /></label>
          <label><span className="adm-label">Tracking number</span><input name="trackingNumber" defaultValue={tracking} className="adm-input" /></label>
          <label className="sm:col-span-2"><span className="adm-label">Tracking link (optional)</span><input name="trackingUrl" defaultValue={trackingUrl} className="adm-input" placeholder="https://…" /></label>
          <p className="adm-hint sm:col-span-2">Only mark as shipped once the parcel has actually been handed to the carrier.</p>
        </div>
      )}
      {collection && status === "ready" && <p className="rounded-lg bg-[#fbf3d9] px-3 py-2 text-[12.5px] text-[#5c4a12]">The customer is emailed that their order is ready to collect, with the bus stop, where to meet and the collection times.</p>}
      {status === "cancelled" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">Cancelling releases or restocks the items (per your inventory settings). If the order was paid, issue a refund separately below.</p>}
      <label className="block"><span className="adm-label">Internal note (optional)</span><input name="note" className="adm-input" maxLength={500} /></label>
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-[#16130f]" /> Email the customer about this update</label>
      <SubmitButton className="adm-btn adm-btn-primary w-full">Update status</SubmitButton>
    </ActionForm>
  );
}

export function NoteForm({ orderId }: { orderId: number }) {
  const [state, action] = useActionState(addNoteAction, undefined);
  return (
    <ActionForm resetOnOk action={action} state={state} className="space-y-2">
      <FormMessage state={state} />
      <input type="hidden" name="orderId" value={orderId} />
      <textarea name="note" className="adm-input min-h-[70px]" placeholder="Add an internal note (not visible to the customer)" maxLength={1000} />
      <SubmitButton className="adm-btn adm-btn-secondary adm-btn-sm">Add note</SubmitButton>
    </ActionForm>
  );
}

export function RefundForm({ orderId, max, defaultRestock, canRestock }: { orderId: number; max: string; defaultRestock: boolean; canRestock: boolean }) {
  const [state, action] = useActionState(refundAction, undefined);
  return (
    <ActionForm action={action} state={state} className="space-y-3" onSubmit={(e) => { if (!window.confirm("Issue this refund? Money will be returned to the customer's original payment method.")) e.preventDefault(); }}>
      <FormMessage state={state} />
      <input type="hidden" name="orderId" value={orderId} />
      <label className="block"><span className="adm-label">Amount (£)</span><input name="amount" defaultValue={max} inputMode="decimal" className="adm-input" /><span className="adm-hint block">Up to £{max} can be refunded.</span></label>
      <label className="block"><span className="adm-label">Reason</span><input name="reason" required className="adm-input" placeholder="e.g. Item returned, damaged in transit" maxLength={300} /></label>
      {canRestock && <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="restock" defaultChecked={defaultRestock} className="h-4 w-4 accent-[#16130f]" /> Return the items to stock</label>}
      <SubmitButton className="adm-btn adm-btn-danger w-full" pending="Processing…">Issue refund</SubmitButton>
    </ActionForm>
  );
}

export function ManualPaymentForm({ orderId, total }: { orderId: number; total: string }) {
  const [state, action] = useActionState(manualPaymentAction, undefined);
  return (
    <ActionForm action={action} state={state} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="orderId" value={orderId} />
      <p className="text-[12.5px] text-neutral-600">For a payment received outside the gateway (e.g. bank transfer) for the full amount of £{total}. Requires the bank reference; the action is recorded in the audit log.</p>
      <label className="block"><span className="adm-label">Payment reference</span><input name="reference" required className="adm-input" placeholder="Bank transfer reference" /></label>
      <label className="block"><span className="adm-label">Method</span><select name="method" className="adm-input"><option>bank transfer</option><option>cash</option><option>card (in person)</option><option>other</option></select></label>
      <label className="block"><span className="adm-label">Note</span><input name="note" className="adm-input" maxLength={500} /></label>
      <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4 accent-[#16130f]" /> I have checked that £{total} has arrived in the business account.</label>
      <SubmitButton className="adm-btn adm-btn-primary w-full">Record payment</SubmitButton>
    </ActionForm>
  );
}
