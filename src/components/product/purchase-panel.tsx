"use client";

import { useMemo, useState } from "react";
import type { Product, Variant } from "@/lib/commerce/types";
import { useStore } from "@/components/state/store-state";
import { HeartIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { formatMoney, priceRange } from "@/lib/format";

const MAX_QTY = 20;

/** Options the shopper must choose deliberately (no preselection), such as ring size. */
const mustChoose = (name: string) => /size/i.test(name) && !/lace/i.test(name);

function initialSelection(product: Product): Record<string, string> {
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const sel: Record<string, string> = {};
  for (const o of product.options) {
    if (o.values.length === 1) sel[o.name] = o.values[0];
    else if (!mustChoose(o.name) && firstAvailable) sel[o.name] = firstAvailable.options[o.name];
  }
  return sel;
}

/**
 * Options, price, availability, quantity and add to bag. Each option is its own row (length,
 * density, size, strap); values with no in-stock combination are struck through. Availability is
 * shown as in stock or sold out only.
 */
export function PurchasePanel({ product }: { product: Product }) {
  const store = useStore();
  const [selected, setSelected] = useState<Record<string, string>>(() => initialSelection(product));
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pop, setPop] = useState(0);

  const hasOptions = product.options.length > 0;
  const variant: Variant | undefined = hasOptions ? product.variants.find((v) => product.options.every((o) => v.options[o.name] === selected[o.name])) : product.variants[0];
  const missing = product.options.filter((o) => !selected[o.name]);
  const productInStock = product.variants.some((v) => v.inStock);
  const { min, varies, compareAt } = priceRange(product);
  const saved = store.ready && store.isWishlisted(product.handle);

  // A value is available if some in-stock variant has it, together with the other selected values.
  const available = useMemo(
    () => (optionName: string, value: string) =>
      product.variants.some((v) => v.inStock && v.options[optionName] === value && product.options.every((o) => o.name === optionName || !selected[o.name] || v.options[o.name] === selected[o.name])),
    [product, selected],
  );

  const choose = (name: string, value: string) => {
    setSelected((s) => ({ ...s, [name]: value }));
    setError(null);
  };

  const add = () => {
    if (missing.length) {
      setError(`Choose a ${missing[0].name.toLowerCase()} first.`);
      return;
    }
    if (!variant?.inStock) return;
    setError(null);
    store.addToBag({ variantId: variant.id, handle: product.handle, title: product.title, variantTitle: hasOptions ? variant.title : null, price: variant.price.amount, image: product.images[0] }, quantity);
    setQuantity(1);
  };

  const status = !productInStock ? "soldout" : variant && !variant.inStock ? "combo-soldout" : "instock";

  return (
    <div>
      <div className="price mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[22px]">
        {variant ? (
          <>
            <span className={variant.compareAtPrice ? "font-medium" : ""}>{formatMoney(variant.price)}</span>
            {variant.compareAtPrice && (
              <>
                <span className="sr-only">, was</span>
                <s className="text-[16px] text-muted">{formatMoney(variant.compareAtPrice)}</s>
                <span className="label-caps bg-gold px-2 py-1.5 text-ground">Save {formatMoney(variant.compareAtPrice.amount - variant.price.amount)}</span>
              </>
            )}
          </>
        ) : compareAt ? (
          <>
            <span className="font-medium">{varies ? `From ${formatMoney(min)}` : formatMoney(min)}</span>
            <span className="sr-only">, was</span>
            <s className="text-[16px] text-muted">{formatMoney(compareAt)}</s>
            <span className="label-caps bg-gold px-2 py-1.5 text-ground">Sale</span>
          </>
        ) : (
          <span>{varies ? `From ${formatMoney(min)}` : formatMoney(min)}</span>
        )}
      </div>

      <p className="mt-3 flex items-center gap-2 text-[13.5px]" aria-live="polite">
        <span className={`h-1.5 w-1.5 rounded-full ${status === "instock" ? "bg-gold" : "bg-muted/50"}`} aria-hidden />
        {status === "instock" ? "In stock" : status === "soldout" ? "Sold out" : "This combination is sold out"}
      </p>

      {product.options.map((o) => (
        <fieldset key={o.name} className="mt-7">
          <legend className="mb-3 flex w-full items-baseline gap-2.5">
            <span className="eyebrow text-muted">{o.name}</span>
            {selected[o.name] && <span className="text-[14px] text-ink">{selected[o.name]}</span>}
          </legend>
          <div className="flex flex-wrap gap-2">
            {o.values.map((value) => {
              const on = selected[o.name] === value;
              const ok = available(o.name, value);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => choose(o.name, value)}
                  aria-pressed={on}
                  aria-label={ok ? value : `${value}, sold out`}
                  className={`min-h-11 min-w-12 rounded-full border px-5 text-[14px] transition-[border-color,background-color,color] duration-300 ${on ? "border-ink bg-ink text-ground" : "border-hairline hover:border-ink"} ${ok ? "" : "text-muted line-through decoration-muted/60"}`}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="mt-8 flex gap-2">
        <div className="flex h-[50px] items-center rounded-full border border-hairline px-1" role="group" aria-label="Quantity">
          <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1 || status !== "instock"} className="flex h-full w-11 items-center justify-center transition-colors hover:bg-raised disabled:opacity-30" aria-label="Decrease quantity">
            <MinusIcon size={15} />
          </button>
          <span key={quantity} className="price pop inline-block w-8 text-center text-[15px]" aria-live="polite" aria-label={`Quantity ${quantity}`}>
            {quantity}
          </span>
          <button type="button" onClick={() => setQuantity((q) => Math.min(MAX_QTY, q + 1))} disabled={quantity >= MAX_QTY || status !== "instock"} className="flex h-full w-11 items-center justify-center transition-colors hover:bg-raised disabled:opacity-30" aria-label="Increase quantity">
            <PlusIcon size={15} />
          </button>
        </div>
        <button type="button" onClick={add} disabled={status !== "instock"} className="btn btn-dark flex-1 px-4">
          {status === "instock" ? "Add to bag" : "Sold out"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!saved) setPop((n) => n + 1);
            store.toggleWishlist(product.handle);
          }}
          className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full border border-hairline transition-colors hover:border-ink"
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <span key={pop} className={pop ? "pop" : ""}>
            <HeartIcon size={19} filled={saved} />
          </span>
        </button>
      </div>
      {error && (
        <p className="mt-3 text-[13.5px] text-[#e8836f]" role="alert">
          {error}
        </p>
      )}
      {status === "soldout" && <p className="mt-3 text-[13px] text-muted">Restock alerts are not available yet. Save it to your wishlist to find it again.</p>}
    </div>
  );
}
