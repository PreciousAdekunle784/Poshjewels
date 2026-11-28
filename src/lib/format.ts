import type { Money, Product } from "./commerce/types";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const gbpWhole = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** £145 for whole amounts, £145.50 otherwise. */
export function formatMoney(m: Money | number) {
  const amount = typeof m === "number" ? m : m.amount;
  return Number.isInteger(amount) ? gbpWhole.format(amount) : gbp.format(amount);
}

export function priceRange(p: Product) {
  const prices = p.variants.map((v) => v.price.amount);
  const min = Math.min(...prices);
  return { min, varies: new Set(prices).size > 1, compareAt: p.variants[0]?.compareAtPrice?.amount };
}
