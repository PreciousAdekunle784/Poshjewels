"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useStore } from "@/components/state/store-state";
import { BrandImage } from "@/components/ui/brand-image";
import { placeOrderAction, quoteAction } from "@/lib/server/actions/checkout";
import { NIGERIAN_STATES } from "@/lib/geo";
import { formatPence } from "@/lib/money";
import type { DeliveryMethod, Quote } from "@/lib/server/checkout";

type Country = { code: string; name: string };

/**
 * Checkout. Every figure shown (prices, availability, delivery, discount, total) comes from the
 * server's quote; the order is priced again on the server when it is placed.
 */
export function CheckoutForm({ countries, mode, pickupCount = 0 }: { countries: Country[]; mode: "flutterwave" | "sandbox" | "none"; pickupCount?: number }) {
  const store = useStore();
  const [f, setF] = useState({ email: "", name: "", phone: "", line1: "", line2: "", city: "", state: "", postcode: "", country: countries.find((c) => c.code === "GB")?.code ?? countries[0]?.code ?? "", busStop: "", note: "" });
  const [method, setMethod] = useState<DeliveryMethod>(countries.length || !pickupCount ? "delivery" : "pickup");
  const [rateId, setRateId] = useState<number | null>(null);
  const [pickupId, setPickupId] = useState<number | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [q, setQ] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [placing, startPlacing] = useTransition();
  const [, startQuote] = useTransition();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const lines = useMemo(() => store.bag.map((l) => ({ variantId: Number(l.variantId), quantity: l.quantity })).filter((l) => Number.isFinite(l.variantId)), [store.bag]);
  const [debouncedEmail, setDebouncedEmail] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedEmail(f.email), 600);
    return () => clearTimeout(t);
  }, [f.email]);

  useEffect(() => {
    if (!store.ready) return;
    let live = true;
    startQuote(async () => {
      const res = await quoteAction({ lines, email: debouncedEmail || undefined, method, address: method === "delivery" && f.country ? { country: f.country, state: f.state, city: f.city } : null, rateId, pickupId, couponCode: coupon || null });
      if (live && res) {
        setQ(res);
        if (method === "delivery") {
          if (res.selected && res.selected.id !== rateId) setRateId(res.selected.id);
          if (rateId && !res.options.some((o) => o.id === rateId)) setRateId(null);
        } else {
          if (res.selected && res.selected.id !== pickupId) setPickupId(res.selected.id);
          if (pickupId && !res.pickups.some((o) => o.id === pickupId)) setPickupId(null);
        }
      }
    });
    return () => {
      live = false;
    };
  }, [store.ready, lines, method, f.country, f.state, f.city, rateId, pickupId, coupon, debouncedEmail]);

  if (!store.ready) return <div className="min-h-[50vh]" />;
  if (!store.bag.length) {
    return (
      <div className="py-16">
        <p className="caps text-[28px]">Your bag is empty</p>
        <Link href="/shop" className="btn btn-dark mt-7">
          Shop the collection
        </Link>
      </div>
    );
  }

  const adjustBag = () => {
    if (!q) return;
    for (const l of store.bag) {
      const ql = q.lines.find((x) => String(x.variantId) === l.variantId);
      if (!ql || ql.available === 0) store.removeFromBag(l.variantId);
      else if (ql.quantity < l.quantity) store.setQuantity(l.variantId, ql.quantity);
    }
    setProblems([]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setProblems([]);
    if (method === "delivery" && !rateId) return setError("Choose a delivery option.");
    if (method === "pickup" && !pickupId) return setError("Choose the bus stop you'll collect from.");
    startPlacing(async () => {
      const res = await placeOrderAction({ ...f, method, rateId: method === "delivery" ? rateId : null, pickupId: method === "pickup" ? pickupId : null, couponCode: coupon, lines });
      if (res.ok) {
        window.location.assign(res.redirect);
      } else {
        setError(res.error);
        setProblems(res.problems ?? []);
      }
    });
  };

  const money = (n: number) => formatPence(n, q?.currency ?? "GBP");
  const input = "field rounded-lg";
  const disabled = mode === "none" || placing || (!countries.length && !pickupCount);
  const chosen = method === "pickup" ? pickupId : rateId;
  const card = (on: boolean) => `flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${on ? "border-gold bg-raised" : "border-hairline hover:border-ink/40"}`;

  return (
    <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12" noValidate>
      <div className="space-y-10 lg:col-span-7">
        {mode === "none" && <p className="rounded-xl border border-gold/40 bg-raised p-4 text-[14px] leading-relaxed text-ink">Online payments aren&rsquo;t connected yet, so orders can&rsquo;t be placed. Your bag is saved on this device.</p>}
        {mode === "sandbox" && <p className="rounded-xl border border-hairline bg-raised p-4 text-[13.5px] leading-relaxed text-muted">Test mode: payments use a development sandbox. No real money is taken.</p>}

        <fieldset>
          <legend className="eyebrow text-gold">1 · Contact</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-[13px] text-muted">Email address</span>
              <input className={input} type="email" autoComplete="email" required value={f.email} onChange={set("email")} />
            </label>
            <label>
              <span className="mb-1.5 block text-[13px] text-muted">Full name</span>
              <input className={input} autoComplete="name" required value={f.name} onChange={set("name")} />
            </label>
            <label>
              <span className="mb-1.5 block text-[13px] text-muted">Phone (for delivery or collection)</span>
              <input className={input} type="tel" autoComplete="tel" required value={f.phone} onChange={set("phone")} />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="eyebrow text-gold">2 · {method === "pickup" ? "How you'll receive it" : "Delivery address"}</legend>
          {pickupCount > 0 && (
            <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="How you'll receive your order">
              {([
                ["delivery", "Home delivery", "To your door"],
                ["pickup", "Collect from a bus stop", "From a popular bus stop near you"],
              ] as const).map(([value, label, hint]) => (
                <label key={value} className={card(method === value)}>
                  <span className="flex gap-3">
                    <input type="radio" name="method" className="mt-1 accent-gold" checked={method === value} onChange={() => (setMethod(value), setError(null))} />
                    <span>
                      <span className="block text-[15px]">{label}</span>
                      <span className="block text-[13px] text-muted">{hint}</span>
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {method === "pickup" ? null : countries.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">{pickupCount ? "Home delivery isn't available yet. Choose bus stop collection above." : "Delivery isn't set up yet, so orders can't be placed."}</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[13px] text-muted">Country</span>
                <select className={input} autoComplete="country" value={f.country} onChange={(e) => setF((s) => ({ ...s, country: e.target.value, state: "" }))}>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[13px] text-muted">Address</span>
                <input className={input} autoComplete="address-line1" required value={f.line1} onChange={set("line1")} />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[13px] text-muted">Apartment, building (optional)</span>
                <input className={input} autoComplete="address-line2" value={f.line2} onChange={set("line2")} />
              </label>
              <label>
                <span className="mb-1.5 block text-[13px] text-muted">Town or city</span>
                <input className={input} autoComplete="address-level2" required value={f.city} onChange={set("city")} />
              </label>
              {f.country === "NG" ? (
                <label>
                  <span className="mb-1.5 block text-[13px] text-muted">State</span>
                  <select className={input} autoComplete="address-level1" required value={f.state} onChange={set("state")}>
                    <option value="">Choose your state</option>
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label>
                  <span className="mb-1.5 block text-[13px] text-muted">County / region (optional)</span>
                  <input className={input} autoComplete="address-level1" value={f.state} onChange={set("state")} />
                </label>
              )}
              <label>
                <span className="mb-1.5 block text-[13px] text-muted">{f.country === "GB" ? "Postcode" : "Postal code (optional)"}</span>
                <input className={input} autoComplete="postal-code" required={f.country === "GB"} value={f.postcode} onChange={set("postcode")} />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[13px] text-muted">Nearest bus stop or landmark (optional)</span>
                <input className={input} maxLength={120} value={f.busStop} onChange={set("busStop")} placeholder="e.g. Stratford Bus Station, or opposite Tesco on High Street" />
                <span className="mt-1.5 block text-[12.5px] text-muted">Helps our driver find you.</span>
              </label>
            </div>
          )}
        </fieldset>

        {method === "pickup" ? (
          <fieldset>
            <legend className="eyebrow text-gold">3 · Choose your bus stop</legend>
            <div className="mt-4 grid gap-2">
              {!q ? (
                <p className="text-[14px] text-muted">Loading collection points…</p>
              ) : q.pickups.length === 0 ? (
                <p className="text-[14px] text-muted">Bus stop collection isn&rsquo;t available right now. Please choose home delivery.</p>
              ) : (
                q.pickups.map((o) => (
                  <label key={o.id} className={card(pickupId === o.id)}>
                    <span className="flex gap-3">
                      <input type="radio" name="pickup" className="mt-1 accent-gold" checked={pickupId === o.id} onChange={() => setPickupId(o.id)} />
                      <span>
                        <span className="block text-[15px]">{o.name}</span>
                        <span className="block text-[13px] text-muted">{o.description}</span>
                        {o.pickup?.directions && <span className="mt-1 block text-[13px] text-ink/80">{o.pickup.directions}</span>}
                        {o.pickup?.times && <span className="block text-[13px] text-ink/80">{o.pickup.times}</span>}
                        {o.freeOver !== null && o.fee > 0 && <span className="block text-[13px] text-muted">Free over {money(o.freeOver)}</span>}
                      </span>
                    </span>
                    <span className="price shrink-0 text-[15px]">{o.fee === 0 ? "Free" : money(o.fee)}</span>
                  </label>
                ))
              )}
              {q && q.pickups.length > 0 && <p className="text-[12.5px] text-muted">We&rsquo;ll email you when your order is ready to collect.</p>}
            </div>
          </fieldset>
        ) : (
        <fieldset>
          <legend className="eyebrow text-gold">3 · Delivery option</legend>
          <div className="mt-4 grid gap-2">
            {!q ? (
              <p className="text-[14px] text-muted">Loading options…</p>
            ) : q.options.length === 0 ? (
              <p className="text-[14px] text-muted">{f.country === "NG" && !f.state ? "Choose your state to see delivery options." : "We don't deliver to this address yet."}</p>
            ) : (
              q.options.map((o) => (
                <label key={o.id} className={`flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${rateId === o.id ? "border-gold bg-raised" : "border-hairline hover:border-ink/40"}`}>
                  <span className="flex gap-3">
                    <input type="radio" name="rate" className="mt-1 accent-gold" checked={rateId === o.id} onChange={() => setRateId(o.id)} />
                    <span>
                      <span className="block text-[15px]">{o.name}</span>
                      <span className="block text-[13px] text-muted">
                        {[o.estimate, o.description].filter(Boolean).join(" · ")}
                        {o.freeOver !== null && o.fee > 0 ? ` · Free over ${money(o.freeOver)}` : ""}
                      </span>
                    </span>
                  </span>
                  <span className="price shrink-0 text-[15px]">{o.fee === 0 ? "Free" : money(o.fee)}</span>
                </label>
              ))
            )}
          </div>
        </fieldset>
        )}

        <fieldset>
          <legend className="eyebrow text-gold">4 · Note (optional)</legend>
          <textarea className={`${input} mt-4 min-h-[88px]`} maxLength={500} value={f.note} onChange={set("note")} placeholder={method === "pickup" ? "Anything we should know about your order or collection?" : "Anything we should know about your order or delivery?"} />
        </fieldset>
      </div>

      <aside className="lg:col-span-5">
        <div className="rounded-2xl border border-hairline bg-raised p-5 lg:sticky lg:top-36 lg:p-6">
          <p className="caps text-[22px]">Order summary</p>
          <ul className="mt-5 divide-y divide-hairline">
            {(q?.lines ?? []).map((l) => {
              const bagLine = store.bag.find((b) => b.variantId === String(l.variantId));
              return (
                <li key={l.variantId} className="flex gap-3 py-3">
                  <span className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-smoke">{bagLine?.image && <BrandImage asset={bagLine.image} sizes="56px" compact className="[&_span]:hidden" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] leading-snug">{l.title}</span>
                    <span className="block text-[12.5px] text-muted">
                      {l.variantTitle ? `${l.variantTitle} · ` : ""}Qty {l.quantity}
                    </span>
                    {l.problem && <span className="block text-[12.5px] text-[#e8836f]">{l.problem}</span>}
                  </span>
                  <span className="price text-[14px]">{money(l.lineTotal)}</span>
                </li>
              );
            })}
          </ul>
          {q && q.problems.length > 0 && (
            <div className="mt-3 rounded-lg border border-[#e8836f]/40 p-3 text-[13px] text-[#e8836f]">
              Some items have changed since you added them.
              <button type="button" onClick={adjustBag} className="ml-1 underline underline-offset-4">
                Update my bag
              </button>
            </div>
          )}

          <div className="mt-5 flex gap-2">
            <label className="sr-only" htmlFor="coupon">
              Discount code
            </label>
            <input id="coupon" className={`${input} min-h-11 uppercase`} placeholder="Discount code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
            <button type="button" className="btn btn-outline min-h-11 px-5" onClick={() => setCoupon(couponInput.trim())} disabled={!couponInput.trim()}>
              Apply
            </button>
          </div>
          {coupon && q?.coupon && (
            <p className="mt-2 flex items-center justify-between text-[13px] text-gold">
              {q.coupon.code}: {q.coupon.label}
              <button type="button" className="text-muted underline underline-offset-4" onClick={() => (setCoupon(""), setCouponInput(""))}>
                Remove
              </button>
            </p>
          )}
          {coupon && q?.couponMessage && <p className="mt-2 text-[13px] text-[#e8836f]">{q.couponMessage}</p>}

          <dl className="mt-5 grid gap-2 border-t border-hairline pt-4 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="price">{q ? money(q.subtotal) : "—"}</dd>
            </div>
            {q && q.discount > 0 && (
              <div className="flex justify-between text-gold">
                <dt>Discount</dt>
                <dd className="price">−{money(q.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">{method === "pickup" ? "Collection" : "Delivery"}</dt>
              <dd className="price">{q?.selected ? (q.deliveryFee === 0 ? "Free" : money(q.deliveryFee)) : "—"}</dd>
            </div>
            <div className="mt-2 flex justify-between border-t border-hairline pt-3 text-[18px]">
              <dt>Total</dt>
              <dd className="price font-medium">{q ? money(q.total) : "—"}</dd>
            </div>
          </dl>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-[#e8836f]/40 p-3 text-[13.5px] text-[#e8836f]">
              {error}
              {problems.length > 0 && (
                <span className="mt-1 block">
                  {problems.map((p) => (
                    <span key={p} className="block">
                      {p}
                    </span>
                  ))}
                </span>
              )}
            </p>
          )}
          <button type="submit" className="btn btn-dark mt-5 w-full" disabled={disabled || !q || q.lines.length === 0 || !chosen}>
            {placing ? "Securing your order…" : `Pay ${q ? money(q.total) : ""} securely`}
          </button>
          <p className="mt-3 text-[12px] leading-relaxed text-muted">
            {mode === "flutterwave" ? "You'll pay on Flutterwave's secure page (card, bank transfer and more). We never see or store your card details." : mode === "sandbox" ? "Test sandbox: no real payment is taken." : "Payments aren't connected yet."}{" "}
            Items are held for you for a short time while you pay.
          </p>
        </div>
      </aside>
    </form>
  );
}
