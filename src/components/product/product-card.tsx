"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/commerce/types";
import { BrandImage } from "@/components/ui/brand-image";
import { CheckIcon, CloseIcon, HeartIcon } from "@/components/ui/icons";
import { useStore } from "@/components/state/store-state";
import { formatMoney, priceRange } from "@/lib/format";

/**
 * Product card. Image (a second view crossfades in on hover where one exists), a label only when the
 * data supports it (Sold out, Sale, New, Best seller), wishlist, category, name, price (sale price with
 * the original struck through) and a visible action:
 *   Add to bag (one variant) · Choose size (one option, picked on the card) · Choose options
 *   (several options, on the product page) · Sold out (disabled).
 * Availability is only ever "in stock" or "sold out": no stock counts are shown or invented.
 */
export function ProductCard({ product, categoryName, sizes, priority, badge }: { product: Product; categoryName?: string; sizes?: string; priority?: boolean; badge?: "bestseller" }) {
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
  const singleOption = product.options.length === 1;
  const needsPage = product.options.length > 1;
  const [primary, secondary] = product.images;
  const swap = secondary?.src ? secondary : null;
  const imgSizes = sizes ?? "(min-width:1280px) 23vw, (min-width:768px) 31vw, 48vw";

  const label = !inStock
    ? { text: "Sold out", cls: "bg-ground/85 text-muted" }
    : product.badge === "Sale"
      ? { text: "Sale", cls: "bg-gold text-ground" }
      : badge === "bestseller" && product.tags.includes("bestseller")
        ? { text: "Best seller", cls: "bg-ink text-ground" }
        : product.badge
          ? { text: product.badge, cls: "bg-ground/85 text-ink" }
          : null;

  const add = (variantIndex: number) => {
    const v = product.variants[variantIndex];
    store.addToBag({ variantId: v.id, handle: product.handle, title: product.title, variantTitle: product.options.length ? v.title : null, price: v.price.amount, image: primary }, 1, { open: false });
    setChoosing(false);
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 1800);
  };
  const toggleWish = () => {
    if (!saved) setPop((n) => n + 1);
    store.toggleWishlist(product.handle);
  };

  const action = "flex h-10 w-full items-center justify-center gap-2 rounded-full border text-[11px] font-medium uppercase tracking-[0.14em] transition-colors duration-300";

  return (
    <article className="group relative flex h-full flex-col border border-hairline/70 bg-raised p-2 pb-3 transition-colors duration-500 hover:border-gold/40 sm:p-2.5 sm:pb-3.5">
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-raised">
        <Link href={href} className="absolute inset-0" aria-label={product.title} tabIndex={-1}>
          <BrandImage asset={primary} sizes={imgSizes} priority={priority} compact className={inStock ? "" : "opacity-75 grayscale-[30%]"} />
          {swap && (
            <span className="absolute inset-0 opacity-0 transition-opacity duration-700 ease-[var(--ease-lux)] [@media(hover:hover)]:group-hover:opacity-100" aria-hidden>
              <BrandImage asset={swap} sizes={imgSizes} />
            </span>
          )}
        </Link>

        {label && <span className={`label-caps pointer-events-none absolute left-2.5 top-2.5 z-10 px-2 py-1.5 ${label.cls}`}>{label.text}</span>}

        <button
          type="button"
          onClick={toggleWish}
          className="absolute right-1.5 top-1.5 z-10 flex h-10 w-10 items-center justify-center text-ink"
          aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          aria-pressed={saved}
        >
          <span key={pop} className={`flex h-8 w-8 items-center justify-center rounded-full bg-ground/85 transition-colors hover:bg-ground ${pop ? "pop" : ""}`}>
            <HeartIcon size={16} filled={saved} />
          </span>
        </button>

        {choosing && singleOption && (
          <div className="fade-up absolute inset-x-0 bottom-0 z-20 bg-ground p-3" role="group" aria-label={`Choose ${product.options[0].name.toLowerCase()} for ${product.title}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="eyebrow text-muted">{product.options[0].name}</span>
              <button type="button" onClick={() => setChoosing(false)} className="-m-1.5 flex h-8 w-8 items-center justify-center" aria-label="Close options">
                <CloseIcon size={15} />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {product.variants.map((v, i) => (
                <button key={v.id} type="button" disabled={!v.inStock} onClick={() => add(i)} aria-label={v.inStock ? `${v.title}, add to bag` : `${v.title}, sold out`} className="min-h-10 min-w-10 rounded-full border border-hairline px-3 text-[13px] transition-colors hover:border-ink hover:bg-ink hover:text-ground disabled:text-muted disabled:line-through disabled:opacity-50 disabled:hover:border-hairline disabled:hover:bg-transparent">
                  {v.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3">
        {categoryName && <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">{categoryName}</p>}
        <h3 className="mt-1.5 text-[14.5px] leading-snug">
          <Link href={href} className="underline-offset-4 hover:underline">
            {product.title}
          </Link>
        </h3>
        <p className="price mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[14px]">
          {compareAt ? (
            <>
              <span className="sr-only">Sale price </span>
              <span className="font-medium">{formatMoney(min)}</span>
              <span className="sr-only">, was </span>
              <s className="text-[13px] text-muted">{formatMoney(compareAt)}</s>
            </>
          ) : (
            <span className="font-medium">{varies ? `From ${formatMoney(min)}` : formatMoney(min)}</span>
          )}
        </p>

        {/* The action sits at the bottom of the card, so buttons line up across a row. */}
        <div className="mt-auto pt-3.5">
          {!inStock ? (
            <button type="button" disabled className={`${action} cursor-not-allowed border-hairline text-muted`}>
              Sold out
            </button>
          ) : needsPage ? (
            <Link href={href} className={`${action} border-ink/30 hover:border-ink hover:bg-ink hover:text-ground`} aria-label={`Choose options for ${product.title}`}>
              Choose options
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => (singleOption ? setChoosing((c) => !c) : add(0))}
              aria-live="polite"
              aria-expanded={singleOption ? choosing : undefined}
              aria-label={added ? `${product.title} added to bag` : singleOption ? `Choose ${product.options[0].name.toLowerCase()} for ${product.title}` : `Add ${product.title} to bag`}
              className={`${action} ${added ? "border-gold bg-gold text-ground" : "border-ink/30 hover:border-ink hover:bg-ink hover:text-ground"}`}
            >
              {added ? (
                <>
                  <CheckIcon size={14} /> Added
                </>
              ) : singleOption ? (
                `Choose ${product.options[0].name.toLowerCase()}`
              ) : (
                "Add to bag"
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
