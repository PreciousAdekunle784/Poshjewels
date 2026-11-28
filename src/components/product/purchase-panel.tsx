"use client";

import { useState } from "react";
import type { Product } from "@/lib/commerce/types";
import { useStore } from "@/components/state/store-state";
import { HeartIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format";

export function PurchasePanel({ product }: { product: Product }) {
  const store = useStore();
  const multi = product.variants.length > 1;
  const [variantId, setVariantId] = useState<string | null>(multi ? null : product.variants[0]?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const variant = product.variants.find((v) => v.id === variantId);
  const shown = variant ?? product.variants[0];
  const saved = store.ready && store.isWishlisted(product.handle);

  const add = () => {
    if (!variant) {
      setError("Choose an option first.");
      return;
    }
    setError(null);
    store.addToBag({ variantId: variant.id, handle: product.handle, title: product.title, variantTitle: multi ? variant.title : null, price: variant.price.amount });
  };

  return (
    <div>
      <p className="price mt-4 text-[19px]">
        {formatMoney(shown.price)}
        {shown.compareAtPrice && <s className="ml-3 text-[16px] text-stone">{formatMoney(shown.compareAtPrice)}</s>}
      </p>
      {multi && (
        <fieldset className="mt-8">
          <legend className="mb-3 text-[13px] text-stone">
            {variant ? <span className="text-obsidian">{variant.title}</span> : "Choose an option"}
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={!v.inStock}
                onClick={() => (setVariantId(v.id), setError(null))}
                aria-pressed={v.id === variantId}
                className={`min-h-11 min-w-12 border px-4 text-[14px] transition-colors ${v.id === variantId ? "border-obsidian bg-obsidian text-ivory" : "border-line hover:border-obsidian"} disabled:line-through disabled:opacity-40`}
              >
                {v.title}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="mt-7 flex gap-2">
        <button type="button" onClick={add} className="btn btn-dark flex-1">
          Add to bag
        </button>
        <button type="button" onClick={() => store.toggleWishlist(product.handle)} className="flex h-[50px] w-[50px] items-center justify-center border border-line transition-colors hover:border-obsidian" aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}>
          <HeartIcon size={19} filled={saved} />
        </button>
      </div>
      {error && (
        <p className="mt-3 text-[13.5px] text-[#8a2f22]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
