"use client";

import { ActionForm } from "@/components/admin/form-bits";

import { useActionState, useState } from "react";
import { submitReview } from "@/lib/server/actions/reviews";

type Review = { id: number; name: string; rating: number; title: string; body: string; verified: boolean; date: string };

const Stars = ({ n, size = 14 }: { n: number; size?: number }) => (
  <span className="inline-flex text-gold" aria-label={`${n} out of 5 stars`} style={{ fontSize: size }}>
    {[1, 2, 3, 4, 5].map((i) => (
      <span key={i} aria-hidden className={i <= Math.round(n) ? "" : "text-hairline"}>★</span>
    ))}
  </span>
);

/** Genuine customer reviews (approved by the team) and the review form. */
export function ProductReviews({ productId, reviews, average }: { productId: number; reviews: Review[]; average: number | null }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [state, action] = useActionState(submitReview, undefined);
  return (
    <section className="container-lux mt-20 lg:mt-28" aria-labelledby="reviews">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <p className="eyebrow text-gold">Customer reviews</p>
          <h2 id="reviews" className="caps t-section mt-2.5">
            {reviews.length ? <>{average!.toFixed(1)} <span className="sr-only">out of 5</span></> : "No reviews yet"}
          </h2>
          {reviews.length > 0 && <p className="mt-2 flex items-center gap-2 text-[14px] text-muted"><Stars n={average!} size={16} /> Based on {reviews.length} review{reviews.length === 1 ? "" : "s"}</p>}
        </div>
        {!state?.ok && <button type="button" className="btn btn-outline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>Write a review</button>}
      </div>

      {state?.ok && <p role="status" className="mt-6 rounded-xl border border-gold/40 bg-raised p-4 text-[14px]">{state.ok}</p>}
      {open && !state?.ok && (
        <ActionForm action={action} state={state} className="mt-6 grid max-w-2xl gap-4 rounded-2xl border border-hairline bg-raised p-5 sm:grid-cols-2">
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="rating" value={rating} />
          <div className="hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-[13px] text-muted">Your rating</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" onClick={() => setRating(i)} aria-label={`${i} star${i === 1 ? "" : "s"}`} aria-pressed={rating === i} className={`text-[28px] leading-none transition-colors ${i <= rating ? "text-gold" : "text-hairline hover:text-gold/60"}`}>★</button>
              ))}
            </div>
          </fieldset>
          <label><span className="mb-1.5 block text-[13px] text-muted">Name (shown)</span><input name="name" required className="field rounded-lg" /></label>
          <label><span className="mb-1.5 block text-[13px] text-muted">Email (not shown)</span><input name="email" type="email" required className="field rounded-lg" /></label>
          <label className="sm:col-span-2"><span className="mb-1.5 block text-[13px] text-muted">Title (optional)</span><input name="title" maxLength={100} className="field rounded-lg" /></label>
          <label className="sm:col-span-2"><span className="mb-1.5 block text-[13px] text-muted">Your review</span><textarea name="body" required minLength={10} maxLength={2000} className="field min-h-[120px] rounded-lg" /></label>
          {state?.error && <p role="alert" className="text-[13.5px] text-[#e8836f] sm:col-span-2">{state.error}</p>}
          <p className="text-[12px] text-muted sm:col-span-2">Reviews are checked by our team before they appear. Reviews from customers who bought this piece are marked as verified.</p>
          <button className="btn btn-dark sm:col-span-2 sm:justify-self-start">Submit review</button>
        </ActionForm>
      )}

      {reviews.length > 0 && (
        <ul className="mt-6 grid gap-6 md:grid-cols-2">
          {reviews.map((r) => (
            <li key={r.id} className="border-b border-hairline pb-6">
              <div className="flex items-center justify-between gap-3">
                <Stars n={r.rating} />
                <span className="text-[12.5px] text-muted">{new Date(r.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
              {r.title && <p className="mt-2 font-serif text-[20px]">{r.title}</p>}
              <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink/85">{r.body}</p>
              <p className="mt-3 text-[12.5px] text-muted">{r.name}{r.verified && <span className="ml-2 text-gold">· Verified purchase</span>}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
