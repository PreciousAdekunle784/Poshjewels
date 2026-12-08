"use client";

import { useActionState, useState } from "react";
import { saveCoupon } from "@/lib/server/actions/coupons";
import { FormMessage, SubmitButton, ActionForm } from "./form-bits";

type Coupon = { id: number; code: string; description: string; type: "percent" | "fixed"; value: number; startsAt: string; endsAt: string; minOrder: number | null; maxDiscount: number | null; usageLimit: number | null; perCustomerLimit: number | null; productIds: number[]; categoryIds: number[]; active: boolean };
const pounds = (p: number | null) => (p === null ? "" : (p / 100).toFixed(2).replace(/\.00$/, ""));

export function CouponForm({ coupon, products, categories }: { coupon?: Coupon; products: { id: number; title: string }[]; categories: { id: number; name: string; dept: string }[] }) {
  const [state, action] = useActionState(saveCoupon, undefined);
  const [type, setType] = useState(coupon?.type ?? "percent");
  const [scope, setScope] = useState(coupon && (coupon.productIds.length || coupon.categoryIds.length) ? "some" : "all");
  return (
    <ActionForm action={action} state={state} className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <section className="adm-card grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><FormMessage state={state} /></div>
          {coupon && <input type="hidden" name="id" value={coupon.id} />}
          <label><span className="adm-label">Code</span><input name="code" defaultValue={coupon?.code} required className="adm-input font-mono uppercase" placeholder="e.g. WELCOME10" /><span className="adm-hint block">Customers type this at checkout (not case-sensitive).</span></label>
          <label><span className="adm-label">Internal description</span><input name="description" defaultValue={coupon?.description} className="adm-input" placeholder="e.g. Instagram launch offer" /></label>
          <label><span className="adm-label">Discount type</span><select name="type" value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")} className="adm-input"><option value="percent">Percentage off</option><option value="fixed">Fixed amount off</option></select></label>
          {type === "percent" ? (
            <label><span className="adm-label">Percentage (%)</span><input name="percent" defaultValue={coupon?.type === "percent" ? coupon.value : ""} inputMode="numeric" required className="adm-input" /></label>
          ) : (
            <label><span className="adm-label">Amount off (£)</span><input name="amount" defaultValue={coupon?.type === "fixed" ? pounds(coupon.value) : ""} inputMode="decimal" required className="adm-input" /></label>
          )}
          <label><span className="adm-label">Starts (optional)</span><input type="datetime-local" name="startsAt" defaultValue={coupon?.startsAt} className="adm-input" /></label>
          <label><span className="adm-label">Expires (optional)</span><input type="datetime-local" name="endsAt" defaultValue={coupon?.endsAt} className="adm-input" /></label>
          <label><span className="adm-label">Minimum order (£, optional)</span><input name="minOrder" defaultValue={pounds(coupon?.minOrder ?? null)} inputMode="decimal" className="adm-input" /></label>
          {type === "percent" && <label><span className="adm-label">Maximum discount (£, optional)</span><input name="maxDiscount" defaultValue={pounds(coupon?.maxDiscount ?? null)} inputMode="decimal" className="adm-input" /></label>}
          <label><span className="adm-label">Total uses allowed (optional)</span><input name="usageLimit" defaultValue={coupon?.usageLimit ?? ""} inputMode="numeric" className="adm-input" /></label>
          <label><span className="adm-label">Uses per customer (optional)</span><input name="perCustomerLimit" defaultValue={coupon?.perCustomerLimit ?? ""} inputMode="numeric" className="adm-input" /><span className="adm-hint block">Counted by email address.</span></label>
        </section>
        <section className="adm-card p-5">
          <p className="adm-label">Applies to</p>
          <div className="flex gap-4 text-[13.5px]">
            <label className="flex items-center gap-2"><input type="radio" checked={scope === "all"} onChange={() => setScope("all")} className="accent-[#16130f]" /> Every product</label>
            <label className="flex items-center gap-2"><input type="radio" checked={scope === "some"} onChange={() => setScope("some")} className="accent-[#16130f]" /> Selected categories or products</label>
          </div>
          {scope === "some" && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <fieldset><legend className="adm-label">Categories</legend><div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-adm-line p-2">{categories.map((c) => <label key={c.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="categoryIds" value={c.id} defaultChecked={coupon?.categoryIds.includes(c.id)} className="accent-[#16130f]" /> {c.dept} · {c.name}</label>)}</div></fieldset>
              <fieldset><legend className="adm-label">Products</legend><div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-adm-line p-2">{products.map((p) => <label key={p.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="productIds" value={p.id} defaultChecked={coupon?.productIds.includes(p.id)} className="accent-[#16130f]" /> {p.title}</label>)}</div></fieldset>
            </div>
          )}
        </section>
      </div>
      <aside>
        <section className="adm-card space-y-4 p-5">
          <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={coupon?.active ?? true} className="h-4 w-4 accent-[#16130f]" /> Active</label>
          <p className="text-[12.5px] text-neutral-600">Every discount is checked again on the server when the order is placed; customers can&rsquo;t change the amount.</p>
          <SubmitButton className="adm-btn adm-btn-primary w-full">{coupon ? "Save coupon" : "Create coupon"}</SubmitButton>
        </section>
      </aside>
    </ActionForm>
  );
}
