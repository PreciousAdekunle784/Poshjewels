"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/components/state/store-state";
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
    <div className={`fixed inset-0 z-[70] ${bagOpen ? "" : "pointer-events-none"}`} aria-hidden={!bagOpen}>
      <div className={`absolute inset-0 bg-obsidian/40 transition-opacity duration-300 ${bagOpen ? "opacity-100" : "opacity-0"}`} onClick={closeBag} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        inert={!bagOpen}
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-white transition-transform duration-500 ease-[var(--ease-lux)] ${bagOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-line px-5 lg:h-[76px]">
          <p className="display text-[26px]">
            Your bag {store.bagCount > 0 && <span className="price font-sans text-[13px] text-stone">({store.bagCount})</span>}
          </p>
          <button type="button" onClick={closeBag} className="-mr-2 flex h-11 w-11 items-center justify-center" aria-label="Close bag">
            <CloseIcon size={22} />
          </button>
        </div>
        {store.bag.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-5 px-5">
            <p className="display text-[34px]">Your bag is empty.</p>
            <p className="text-stone">Start with something new this season.</p>
            <Link href="/new-arrivals" className="btn btn-dark">
              Shop new arrivals
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {store.bag.map((l) => (
                <li key={l.variantId} className="flex gap-4 py-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <Link href={`/products/${l.handle}`} className="text-[15px] font-medium leading-snug hover:underline">
                        {l.title}
                      </Link>
                      <span className="price shrink-0">{formatMoney(l.price * l.quantity)}</span>
                    </div>
                    {l.variantTitle && <p className="mt-0.5 text-[13px] text-stone">{l.variantTitle}</p>}
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex h-9 items-center border border-line">
                        <button type="button" onClick={() => store.setQuantity(l.variantId, l.quantity - 1)} className="flex h-9 w-9 items-center justify-center" aria-label={`Decrease ${l.title}`}>
                          <MinusIcon size={14} />
                        </button>
                        <span className="price w-7 text-center text-[13px]">{l.quantity}</span>
                        <button type="button" onClick={() => store.setQuantity(l.variantId, l.quantity + 1)} className="flex h-9 w-9 items-center justify-center" aria-label={`Increase ${l.title}`}>
                          <PlusIcon size={14} />
                        </button>
                      </div>
                      <button type="button" onClick={() => store.removeFromBag(l.variantId)} className="text-[13px] text-stone underline-offset-4 hover:text-obsidian hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-5">
              <div className="flex items-baseline justify-between">
                <span className="text-[15px]">Subtotal</span>
                <span className="price text-[18px]">{formatMoney(store.subtotal)}</span>
              </div>
              <button type="button" disabled className="btn btn-dark mt-5 w-full">
                Checkout — coming soon
              </button>
              <p className="mt-3 text-[12.5px] leading-relaxed text-stone">Online payment is being connected. Your bag is saved on this device until checkout opens.</p>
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
