"use client";

import Link from "next/link";
import { useStore } from "@/components/state/store-state";
import { BrandImage } from "@/components/ui/brand-image";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format";

export function BagView() {
  const store = useStore();
  if (!store.ready) return <div className="min-h-[40vh]" />;
  if (store.bag.length === 0) {
    return (
      <div className="py-16">
        <p className="caps text-[30px]">Your bag is empty</p>
        <Link href="/new-arrivals" className="btn btn-dark mt-7">
          Shop new arrivals
        </Link>
      </div>
    );
  }
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <ul className="divide-y divide-hairline border-y border-hairline lg:col-span-8">
        {store.bag.map((l) => (
          <li key={l.variantId} className="flex flex-wrap items-center justify-between gap-4 py-6">
            <div className="flex items-center gap-4">
              <Link href={`/products/${l.handle}`} className="relative block aspect-[4/5] w-[72px] shrink-0 overflow-hidden bg-raised" tabIndex={-1} aria-hidden>
                {l.image && <BrandImage asset={l.image} sizes="72px" compact className="[&_span]:hidden" />}
              </Link>
              <div>
              <Link href={`/products/${l.handle}`} className="text-[15.5px] underline-offset-4 hover:underline">
                {l.title}
              </Link>
              {l.variantTitle && <p className="text-[13px] text-muted">{l.variantTitle}</p>}
              <p className="price text-[13px] text-muted">{formatMoney(l.price)} each</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="inline-flex h-10 items-center border border-hairline">
                <button type="button" onClick={() => store.setQuantity(l.variantId, l.quantity - 1)} className="flex h-10 w-10 items-center justify-center" aria-label={`Decrease ${l.title}`}>
                  <MinusIcon size={14} />
                </button>
                <span key={l.quantity} className="price pop inline-block w-8 text-center text-[14px]">
                  {l.quantity}
                </span>
                <button type="button" onClick={() => store.setQuantity(l.variantId, l.quantity + 1)} className="flex h-10 w-10 items-center justify-center" aria-label={`Increase ${l.title}`}>
                  <PlusIcon size={14} />
                </button>
              </div>
              <span className="price w-20 text-right">{formatMoney(l.price * l.quantity)}</span>
              <button type="button" onClick={() => store.removeFromBag(l.variantId)} className="text-[13px] text-muted underline underline-offset-4 hover:text-ink">
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="h-fit bg-raised p-6 lg:col-span-4">
        <p className="caps text-[22px]">Summary</p>
        <div className="mt-5 flex items-baseline justify-between">
          <span>Subtotal</span>
          <span className="price text-[18px]">{formatMoney(store.subtotal)}</span>
        </div>
        <button type="button" disabled className="btn btn-dark mt-6 w-full">
          Checkout — coming soon
        </button>
        <p className="mt-3 text-[12.5px] leading-relaxed text-muted">Online payment is being connected. Delivery and payment options will appear here when checkout opens. Your bag is saved on this device.</p>
      </aside>
    </div>
  );
}
