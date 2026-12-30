"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deletePickup, deleteRate, deleteZone, savePickup, saveRate, saveZone } from "@/lib/server/actions/shipping";
import { FormMessage, SubmitButton, ActionForm } from "@/components/admin/form-bits";

type Zone = { id: number; name: string; countries: string[]; states: string[]; cities: string[]; active: boolean; sortOrder: number };
type Rate = { id: number; zoneId: number; name: string; description: string; price: number; freeOver: number | null; minDays: number | null; maxDays: number | null; active: boolean; sortOrder: number };
const pounds = (p: number | null | undefined) => (p === null || p === undefined ? "" : (p / 100).toFixed(2).replace(/\.00$/, ""));

export function ZoneForm({ zone, countries, states }: { zone?: Zone; countries: Record<string, string>; states: string[] }) {
  const [state, action] = useActionState(saveZone, undefined);
  const [selected, setSelected] = useState<string[]>(zone?.countries ?? []);
  const [pending, start] = useTransition();
  const router = useRouter();
  const ngOnly = selected.length === 1 && selected[0] === "NG";
  return (
    <ActionForm action={action} state={state} className="grid gap-3">
      <FormMessage state={state} />
      {zone && <input type="hidden" name="id" value={zone.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <label><span className="adm-label">Zone name</span><input name="name" defaultValue={zone?.name} required className="adm-input" placeholder="e.g. United Kingdom, Lagos, Rest of world" /></label>
        <label><span className="adm-label">Order</span><input name="sortOrder" type="number" defaultValue={zone?.sortOrder ?? 0} className="adm-input" /></label>
      </div>
      <fieldset>
        <legend className="adm-label">Countries</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {Object.entries(countries).map(([code, name]) => (
            <label key={code} className="flex items-center gap-1.5 text-[13px]"><input type="checkbox" name="countries" value={code} checked={selected.includes(code)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, code] : s.filter((x) => x !== code)))} className="accent-[#16130f]" /> {name}</label>
          ))}
          <label className="flex items-center gap-1.5 text-[13px] font-medium"><input type="checkbox" name="countries" value="*" checked={selected.includes("*")} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, "*"] : s.filter((x) => x !== "*")))} className="accent-[#16130f]" /> Rest of the world</label>
        </div>
      </fieldset>
      {ngOnly && (
        <fieldset>
          <legend className="adm-label">Nigerian states <span className="font-normal text-neutral-500">(leave all unticked for the whole country)</span></legend>
          <div className="grid max-h-48 grid-cols-2 gap-1 overflow-y-auto rounded-lg border border-adm-line p-2 sm:grid-cols-3">
            {states.map((s) => <label key={s} className="flex items-center gap-1.5 text-[12.5px]"><input type="checkbox" name="states" value={s} defaultChecked={zone?.states.includes(s)} className="accent-[#16130f]" /> {s}</label>)}
          </div>
          <label className="mt-2 block"><span className="adm-label">Cities (optional, comma-separated)</span><input name="cities" defaultValue={zone?.cities.join(", ")} className="adm-input" placeholder="e.g. Ikeja, Lekki, Victoria Island" /><span className="adm-hint block">Only addresses in these cities match this zone. More specific zones take priority over broader ones.</span></label>
        </fieldset>
      )}
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={zone?.active ?? true} className="h-4 w-4 accent-[#16130f]" /> Active</label>
      <div className="flex justify-end gap-2">
        {zone && <button type="button" className="adm-btn adm-btn-danger" disabled={pending} onClick={() => window.confirm(`Delete the zone “${zone.name}” and its delivery options?`) && start(async () => { await deleteZone(zone.id); router.refresh(); })}>Delete zone</button>}
        <SubmitButton>{zone ? "Save zone" : "Add zone"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function RateForm({ rate, zoneId }: { rate?: Rate; zoneId: number }) {
  const [state, action] = useActionState(saveRate, undefined);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <ActionForm action={action} state={state} className="grid gap-3 sm:grid-cols-6">
      <div className="sm:col-span-6"><FormMessage state={state} /></div>
      {rate && <input type="hidden" name="id" value={rate.id} />}
      <input type="hidden" name="zoneId" value={zoneId} />
      <label className="sm:col-span-2"><span className="adm-label">Option name</span><input name="name" defaultValue={rate?.name} required className="adm-input" placeholder="e.g. Royal Mail Tracked 48" /></label>
      <label className="sm:col-span-2"><span className="adm-label">Description (optional)</span><input name="description" defaultValue={rate?.description} className="adm-input" placeholder="e.g. Signed for" /></label>
      <label><span className="adm-label">Charge (£)</span><input name="price" defaultValue={pounds(rate?.price ?? null)} inputMode="decimal" required className="adm-input" /></label>
      <label><span className="adm-label">Free over (£)</span><input name="freeOver" defaultValue={pounds(rate?.freeOver ?? null)} inputMode="decimal" className="adm-input" placeholder="—" /></label>
      <label><span className="adm-label">Min. days</span><input name="minDays" defaultValue={rate?.minDays ?? ""} inputMode="numeric" className="adm-input" /></label>
      <label><span className="adm-label">Max. days</span><input name="maxDays" defaultValue={rate?.maxDays ?? ""} inputMode="numeric" className="adm-input" /></label>
      <label><span className="adm-label">Order</span><input name="sortOrder" type="number" defaultValue={rate?.sortOrder ?? 0} className="adm-input" /></label>
      <label className="flex items-end gap-2 pb-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={rate?.active ?? true} className="h-4 w-4 accent-[#16130f]" /> Active</label>
      <div className="flex items-end justify-end gap-2 sm:col-span-2">
        {rate && <button type="button" className="adm-btn adm-btn-danger" disabled={pending} onClick={() => window.confirm(`Delete “${rate.name}”?`) && start(async () => { await deleteRate(rate.id); router.refresh(); })}>Delete</button>}
        <SubmitButton>{rate ? "Save" : "Add option"}</SubmitButton>
      </div>
      <p className="adm-hint sm:col-span-6">Delivery times are shown to customers as an estimate; only enter times you can meet.</p>
    </ActionForm>
  );
}

type Pickup = { id: number; name: string; town: string; postcode: string; directions: string; times: string; price: number; freeOver: number | null; active: boolean; sortOrder: number };

export function PickupForm({ pickup }: { pickup?: Pickup }) {
  const [state, action] = useActionState(savePickup, undefined);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <ActionForm action={action} state={state} className="grid gap-3 sm:grid-cols-6">
      <div className="sm:col-span-6"><FormMessage state={state} /></div>
      {pickup && <input type="hidden" name="id" value={pickup.id} />}
      <label className="sm:col-span-3"><span className="adm-label">Bus stop</span><input name="name" defaultValue={pickup?.name} required className="adm-input" placeholder="e.g. Stratford Bus Station, Stop E" /></label>
      <label className="sm:col-span-2"><span className="adm-label">Town or city</span><input name="town" defaultValue={pickup?.town} required className="adm-input" placeholder="e.g. London" /></label>
      <label><span className="adm-label">Postcode</span><input name="postcode" defaultValue={pickup?.postcode} className="adm-input uppercase" placeholder="Optional" /></label>
      <label className="sm:col-span-3"><span className="adm-label">Where to meet (optional)</span><input name="directions" defaultValue={pickup?.directions} maxLength={300} className="adm-input" placeholder="e.g. By the shelter facing the shopping centre" /></label>
      <label className="sm:col-span-3"><span className="adm-label">Collection times (optional)</span><input name="times" defaultValue={pickup?.times} maxLength={200} className="adm-input" placeholder="e.g. Saturdays 12–4pm, by arrangement" /></label>
      <label><span className="adm-label">Charge (£)</span><input name="price" defaultValue={pounds(pickup?.price ?? null)} inputMode="decimal" required className="adm-input" placeholder="0" /></label>
      <label><span className="adm-label">Free over (£)</span><input name="freeOver" defaultValue={pounds(pickup?.freeOver ?? null)} inputMode="decimal" className="adm-input" placeholder="—" /></label>
      <label><span className="adm-label">Order</span><input name="sortOrder" type="number" defaultValue={pickup?.sortOrder ?? 0} className="adm-input" /></label>
      <label className="flex items-end gap-2 pb-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={pickup?.active ?? true} className="h-4 w-4 accent-[#16130f]" /> Active</label>
      <div className="flex items-end justify-end gap-2 sm:col-span-2">
        {pickup && <button type="button" className="adm-btn adm-btn-danger" disabled={pending} onClick={() => window.confirm(`Delete the collection point “${pickup.name}”?`) && start(async () => { await deletePickup(pickup.id); router.refresh(); })}>Delete</button>}
        <SubmitButton>{pickup ? "Save" : "Add collection point"}</SubmitButton>
      </div>
      <p className="adm-hint sm:col-span-6">Customers see the stop, where to meet and the times at checkout and in their &ldquo;ready to collect&rdquo; email. Only list stops and times you can keep.</p>
    </ActionForm>
  );
}
