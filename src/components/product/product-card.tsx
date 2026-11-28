"use client";

import Link from "next/link";
import { useState } from "react";
import type { Product } from "@/lib/commerce/types";
import { BrandImage } from "@/components/ui/brand-image";
import { CloseIcon, HeartIcon, PlusIcon } from "@/components/ui/icons";
import { useStore } from "@/components/state/store-state";
import { formatMoney, priceRange } from "@/lib/format";

export function ProductCard({ product, categoryName, sizes, priority }: { product: Product; categoryName?: string; sizes?: string; priority?: boolean }) {
  const store = useStore();
  const [choosing, setChoosing] = useState(false);
  const href = `/products/${product.handle}`;
  const { min, varies, compareAt } = priceRange(product);
  const multi = product.variants.length > 1;
  const saved = store.ready && store.isWishlisted(product.handle);
  const inStock = product.variants.some((v) => v.inStock);

  const add = (variantIndex: number) => {
    const v = product.variants[variantIndex];
    store.addToBag({ variantId: v.id, handle: product.handle, title: product.title, variantTitle: multi ? v.title : null, price: v.price.amount });
    setChoosing(false);
  };
  const quickAdd = () => (multi ? setChoosing(true) : add(0));

  return (
    <article className="group relative">
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-ivory">
        <Link href={href} className="absolute inset-0" aria-label={product.title}>
          <BrandImage asset={product.images[0]} sizes={sizes ?? "(min-width:1280px) 23vw, (min-width:768px) 31vw, 48vw"} priority={priority} compact />
        </Link>
        {product.badge && <span className="pointer-events-none absolute left-0 top-0 z-10 bg-gold px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-obsidian">{product.badge}</span>}
        <button
          type="button"
          onClick={() => store.toggleWishlist(product.handle)}
          className="absolute right-1.5 top-1.5 z-10 flex h-10 w-10 items-center justify-center text-obsidian"
          aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          aria-pressed={saved}
        >
          <span className="flex h-8 w-8 items-center justify-center bg-white/90">
            <HeartIcon size={16} filled={saved} />
          </span>
        </button>

        {inStock && !choosing && (
          <>
            {/* Pointer devices: a strip slides up on hover. */}
            <button
              type="button"
              onClick={quickAdd}
              className="absolute inset-x-0 bottom-0 z-10 hidden h-11 translate-y-full items-center justify-center bg-obsidian text-[13px] font-medium text-ivory transition-transform duration-500 ease-[var(--ease-lux)] focus-visible:translate-y-0 group-hover:translate-y-0 [@media(hover:hover)]:flex"
            >
              {multi ? "Choose an option" : "Quick add"}
            </button>
            {/* Touch devices: a small, always-visible add button. */}
            <button type="button" onClick={quickAdd} className="absolute bottom-0 right-0 z-10 flex h-11 w-11 items-center justify-center bg-white/95 [@media(hover:hover)]:hidden" aria-label={`Add ${product.title} to bag`}>
              <PlusIcon size={18} />
            </button>
          </>
        )}
        {choosing && (
          <div className="fade-up absolute inset-x-0 bottom-0 z-20 bg-white p-3" role="group" aria-label={`Choose an option for ${product.title}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] text-stone">Choose an option</span>
              <button type="button" onClick={() => setChoosing(false)} className="-m-1 p-1" aria-label="Close options">
                <CloseIcon size={15} />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {product.variants.map((v, i) => (
                <button key={v.id} type="button" disabled={!v.inStock} onClick={() => add(i)} className="min-h-9 border border-line px-3 text-[13px] transition-colors hover:border-obsidian hover:bg-obsidian hover:text-ivory disabled:line-through disabled:opacity-40">
                  {v.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 pr-1">
        {categoryName && <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone">{categoryName}</p>}
        <h3 className="mt-1 text-[14.5px] font-medium leading-snug">
          <Link href={href} className="hover:underline hover:underline-offset-4">
            {product.title}
          </Link>
        </h3>
        <p className="price mt-1 text-[14px]">
          {compareAt ? (
            <>
              <span>{formatMoney(min)}</span>
              <s className="ml-2 text-stone">{formatMoney(compareAt)}</s>
            </>
          ) : (
            <span>{varies ? `From ${formatMoney(min)}` : formatMoney(min)}</span>
          )}
        </p>
      </div>
    </article>
  );
}
