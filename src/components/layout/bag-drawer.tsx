"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/components/state/store-state";
import { BrandImage } from "@/components/ui/brand-image";
import { CloseIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format";

/** Slide-in bag. Checkout is clearly marked as not yet available until payments are connected. */
export function BagDrawer() {
  const store = useStore();
  const pathname = usePathname();
  const { bagOpen, closeBag } = store;

  useEffect(() => {
    closeBag();
  }, [pathname, closeBag]);

  useEffect(() => {
    if (!bagOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeBag();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [bagOpen, closeBag]);

  return (
    // On phones the drawer stops above the bottom navigation, so the nav stays visible (Cart active)
    // and never sits over the bag's controls.
    <div className={`fixed inset-x-0 top-0 bottom-[calc(var(--bottom-nav)+1px+env(safe-area-inset-bottom))] z-[70] lg:bottom-0 ${bagOpen ? "" : "pointer-events-none"}`} aria-hidden={!bagOpen}>
      <div className={`absolute inset-0 bg-deep/70 transition-opacity duration-300 ${bagOpen ? "opacity-100" : "opacity-0"}`} onClick={closeBag} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        inert={!bagOpen}
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-ground transition-[transform,visibility] duration-500 ease-[var(--ease-lux)] ${bagOpen ? "visible translate-x-0" : "invisible translate-x-full"}`}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-hairline px-5 lg:h-[76px]">
          <p className="caps text-[24px]">
            Your bag {store.bagCount > 0 && <span className="price ml-1 align-middle font-sans text-[13px] text-muted">{store.bagCount} {store.bagCount === 1 ? "item" : "items"}</span>}
          </p>
          <button type="button" onClick={closeBag} className="-mr-2 flex h-11 w-11 items-center justify-center" aria-label="Close bag">
            <CloseIcon size={22} />
          </button>
        </div>
        {store.bag.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-5 px-5">
            <p className="caps text-[30px]">Your bag is empty</p>
            <p className="text-muted">Start with something new this season.</p>
            <Link href="/new-arrivals" className="btn btn-dark">
              Shop new arrivals
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-hairline overflow-y-auto px-5">
              {store.bag.map((l) => (
                <li key={l.variantId} className="fade-up flex gap-4 py-5">
                  <Link href={`/products/${l.handle}`} className="relative block aspect-[4/5] w-[76px] shrink-0 overflow-hidden bg-raised" tabIndex={-1} aria-hidden>
                    {l.image && <BrandImage asset={l.image} sizes="76px" compact className="[&_span]:hidden" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <Link href={`/products/${l.handle}`} className="text-[14.5px] leading-snug hover:underline hover:underline-offset-4">
                        {l.title}
                      </Link>
                      <span key={l.quantity} className="price fade-in shrink-0 text-[14.5px] font-medium">{formatMoney(l.price * l.quantity)}</span>
                    </div>
                    {l.variantTitle && <p className="mt-0.5 text-[13px] text-muted">{l.variantTitle}</p>}
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex h-9 items-center border border-hairline">
                        <button type="button" onClick={() => store.setQuantity(l.variantId, l.quantity - 1)} className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-raised" aria-label={l.quantity === 1 ? `Remove ${l.title}` : `Decrease ${l.title}`}>
                          <MinusIcon size={14} />
                        </button>
                        <span key={l.quantity} className="price pop inline-block w-7 text-center text-[13px]" aria-live="polite">
                          {l.quantity}
                        </span>
                        <button type="button" onClick={() => store.setQuantity(l.variantId, l.quantity + 1)} disabled={l.quantity >= 20} className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-raised disabled:opacity-30" aria-label={`Increase ${l.title}`}>
                          <PlusIcon size={14} />
                        </button>
                      </div>
                      <button type="button" onClick={() => store.removeFromBag(l.variantId)} className="text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-hairline px-5 pb-5 pt-5 lg:pb-[calc(20px+env(safe-area-inset-bottom))]">
              <div className="flex items-baseline justify-between">
                <span className="text-[15px]">Subtotal</span>
                <span className="price text-[18px]">{formatMoney(store.subtotal)}</span>
              </div>
              <button type="button" disabled className="btn btn-dark mt-5 w-full">
                Checkout — coming soon
              </button>
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted">Online payment is being connected. Your bag is saved on this device until checkout opens.</p>
              <Link href="/bag" className="mt-3 inline-block text-[13px] underline underline-offset-4">
                View bag
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
