"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/commerce/types";
import { BrandImage } from "@/components/ui/brand-image";
import { CheckIcon, CloseIcon, HeartIcon, PlusIcon } from "@/components/ui/icons";
import { useStore } from "@/components/state/store-state";
import { formatMoney, priceRange } from "@/lib/format";

/**
 * Product card. Image (with a second view on hover when one exists), wishlist, quick add, name and
 * price. Availability is only ever "in stock" or "sold out": no stock counts are shown or invented.
 */
export function ProductCard({ product, categoryName, sizes, priority }: { product: Product; categoryName?: string; sizes?: string; priority?: boolean }) {
  const store = useStore();
  const [choosing, setChoosing] = useState(false);
  const [added, setAdded] = useState(false);
  const [pop, setPop] = useState(0);
  const addedTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(addedTimer.current), []);

  const href = `/products/${product.handle}`;
  const { min, varies, compareAt } = priceRange(product);
  const saved = store.ready && store.isWishlisted(product.handle);
  const inStock = product.variants.some((v) => v.inStock);
  // One option (e.g. ring size) can be chosen on the card; several (length and density) need the product page.
  const singleOption = product.options.length === 1;
  const needsPage = product.options.length > 1;
  const [primary, secondary] = product.images;
  const swap = secondary?.src ? secondary : null;

  const add = (variantIndex: number) => {
    const v = product.variants[variantIndex];
    store.addToBag({ variantId: v.id, handle: product.handle, title: product.title, variantTitle: product.options.length ? v.title : null, price: v.price.amount, image: primary }, 1, { open: false });
    setChoosing(false);
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 1800);
  };
  const quickAdd = () => (singleOption ? setChoosing(true) : add(0));
  const toggleWish = () => {
    if (!saved) setPop((n) => n + 1);
    store.toggleWishlist(product.handle);
  };

  const quickLabel = added ? "Added to bag" : singleOption ? `Choose ${product.options[0].name.toLowerCase()}` : "Quick add";

  return (
    <article className="group relative">
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-ivory">
        <Link href={href} className="absolute inset-0" aria-label={product.title} tabIndex={-1}>
          <BrandImage asset={primary} sizes={sizes ?? "(min-width:1280px) 23vw, (min-width:768px) 31vw, 48vw"} priority={priority} compact className={inStock ? "" : "opacity-70 grayscale-[35%]"} />
          {swap && (
            <span className="absolute inset-0 opacity-0 transition-opacity duration-700 ease-[var(--ease-lux)] [@media(hover:hover)]:group-hover:opacity-100" aria-hidden>
              <BrandImage asset={swap} sizes={sizes ?? "(min-width:1280px) 23vw, (min-width:768px) 31vw, 48vw"} />
            </span>
          )}
        </Link>

        {/* Labels: restrained, top-left. Sold out takes precedence. */}
        <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex gap-1.5">
          {!inStock ? (
            <span className="label-caps bg-white/95 px-2 py-1.5 text-stone">Sold out</span>
          ) : product.badge === "Sale" ? (
            <span className="label-caps bg-gold px-2 py-1.5 text-obsidian">Sale</span>
          ) : product.badge ? (
            <span className="label-caps bg-white/95 px-2 py-1.5 text-obsidian">{product.badge}</span>
          ) : null}
        </span>

        <button
          type="button"
          onClick={toggleWish}
          className="absolute right-1.5 top-1.5 z-10 flex h-10 w-10 items-center justify-center text-obsidian"
          aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          aria-pressed={saved}
        >
          <span key={pop} className={`flex h-8 w-8 items-center justify-center rounded-full bg-white/90 transition-colors hover:bg-white ${pop ? "pop" : ""}`}>
            <HeartIcon size={16} filled={saved} />
          </span>
        </button>

        {inStock && !choosing && (
          <>
            {/* Pointer devices: a strip slides up on hover or keyboard focus. */}
            {needsPage ? (
              <Link
                href={href}
                className="absolute inset-x-2.5 bottom-2.5 z-10 hidden h-10 translate-y-[calc(100%+12px)] items-center justify-center bg-white/95 text-[13px] text-obsidian transition-transform duration-500 ease-[var(--ease-lux)] hover:bg-white focus-visible:translate-y-0 group-hover:translate-y-0 [@media(hover:hover)]:flex"
              >
                Choose options
              </Link>
            ) : (
              <button
                type="button"
                onClick={quickAdd}
                aria-live="polite"
                className={`absolute inset-x-2.5 bottom-2.5 z-10 hidden h-10 items-center justify-center gap-2 text-[13px] transition-[transform,background-color,color] duration-500 ease-[var(--ease-lux)] focus-visible:translate-y-0 group-hover:translate-y-0 [@media(hover:hover)]:flex ${added ? "translate-y-0 bg-obsidian text-ivory" : "translate-y-[calc(100%+12px)] bg-white/95 text-obsidian hover:bg-obsidian hover:text-ivory"}`}
              >
                {added && <CheckIcon size={15} />}
                {quickLabel}
              </button>
            )}
            {/* Touch devices: a small, always-visible add button (or a link when options need the product page). */}
            {needsPage ? (
              <Link href={href} className="absolute bottom-1.5 right-1.5 z-10 flex h-10 w-10 items-center justify-center [@media(hover:hover)]:hidden" aria-label={`Choose options for ${product.title}`}>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90">
                  <PlusIcon size={16} />
                </span>
              </Link>
            ) : (
              <button type="button" onClick={quickAdd} className="absolute bottom-1.5 right-1.5 z-10 flex h-10 w-10 items-center justify-center [@media(hover:hover)]:hidden" aria-label={added ? `${product.title} added to bag` : `Add ${product.title} to bag`}>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${added ? "bg-obsidian text-ivory" : "bg-white/90"}`}>{added ? <CheckIcon size={16} /> : <PlusIcon size={16} />}</span>
              </button>
            )}
          </>
        )}
        {choosing && singleOption && (
          <div className="fade-up absolute inset-x-0 bottom-0 z-20 bg-white p-3" role="group" aria-label={`Choose ${product.options[0].name.toLowerCase()} for ${product.title}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] text-stone">{product.options[0].name}</span>
              <button type="button" onClick={() => setChoosing(false)} className="-m-1 p-1" aria-label="Close options">
                <CloseIcon size={15} />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {product.variants.map((v, i) => (
                <button key={v.id} type="button" disabled={!v.inStock} onClick={() => add(i)} aria-label={v.inStock ? `${v.title}, add to bag` : `${v.title}, sold out`} className="min-h-9 min-w-9 border border-line px-2.5 text-[13px] transition-colors hover:border-obsidian hover:bg-obsidian hover:text-ivory disabled:text-stone disabled:line-through disabled:opacity-50 disabled:hover:border-line disabled:hover:bg-transparent">
                  {v.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 pr-1">
        {categoryName && <p className="text-[11.5px] tracking-[0.02em] text-stone">{categoryName}</p>}
        <h3 className="mt-1 text-[15px] leading-snug">
          <Link href={href} className="underline-offset-4 hover:underline">
            {product.title}
          </Link>
        </h3>
        <p className="price mt-1.5 text-[14px] font-medium">
          {compareAt ? (
            <>
              <span className="sr-only">Sale price </span>
              <span>{formatMoney(min)}</span>
              <span className="sr-only">, was </span>
              <s className="ml-2 font-normal text-stone">{formatMoney(compareAt)}</s>
            </>
          ) : (
            <span>{varies ? `From ${formatMoney(min)}` : formatMoney(min)}</span>
          )}
        </p>
      </div>
    </article>
  );
}
