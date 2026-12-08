"use client";

import { useActionState, useState } from "react";
import { adjustStockAction, setThresholdAction } from "@/lib/server/actions/inventory";
import { SubmitButton, ActionForm } from "@/components/admin/form-bits";

export function AdjustStock({ variantId, label }: { variantId: number; label: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(adjustStockAction, undefined);
  return (
    <div className="relative">
      <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>Adjust</button>
      {state?.ok && !open && <span className="ml-2 text-[12px] text-emerald-700">{state.ok}</span>}
      {open && (
        <ActionForm action={action} state={state} className="adm-in absolute right-0 top-full z-20 mt-1 w-72 space-y-2 rounded-xl border border-adm-line bg-white p-3 shadow-lg">
          <p className="text-[12.5px] font-medium">{label}</p>
          <input type="hidden" name="variantId" value={variantId} />
          <div className="flex gap-2">
            <select name="mode" className="adm-input" aria-label="Adjustment">
              <option value="increase">Add (delivery received)</option>
              <option value="decrease">Remove (damaged, lost…)</option>
              <option value="set">Set exact count</option>
            </select>
            <input name="amount" inputMode="numeric" required className="adm-input w-20" aria-label="Quantity" placeholder="Qty" />
          </div>
          <input name="note" className="adm-input" placeholder="Reason (recorded in history)" maxLength={200} />
          {state?.error && <p className="text-[12.5px] text-red-700">{state.error}</p>}
          {state?.ok && <p className="text-[12.5px] text-emerald-700">{state.ok}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => setOpen(false)}>Close</button>
            <SubmitButton className="adm-btn adm-btn-primary adm-btn-sm">Save</SubmitButton>
          </div>
        </ActionForm>
      )}
    </div>
  );
}

export function ThresholdForm({ variantId, value }: { variantId: number; value: number }) {
  const [state, action] = useActionState(setThresholdAction, undefined);
  return (
    <ActionForm action={action} state={state} className="flex items-center gap-1">
      <input type="hidden" name="variantId" value={variantId} />
      <input name="threshold" defaultValue={value} inputMode="numeric" className="adm-input min-h-8 w-14 py-1 text-[12.5px]" aria-label="Low-stock threshold" />
      <SubmitButton className="adm-btn adm-btn-secondary adm-btn-sm px-2" pending="…">Set</SubmitButton>
      {state?.ok && <span className="text-[11.5px] text-emerald-700">✓</span>}
      {state?.error && <span className="text-[11.5px] text-red-700">{state.error}</span>}
    </ActionForm>
  );
}
