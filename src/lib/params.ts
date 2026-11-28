import { SORTS, type ProductQuery, type SortKey } from "./commerce/types";

export type SearchParams = Promise<{ [k: string]: string | string[] | undefined }>;
type SP = { [k: string]: string | string[] | undefined };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function readSort(sp: SP): SortKey | undefined {
  const v = first(sp.sort);
  return v && v in SORTS ? (v as SortKey) : undefined;
}

/** Price bands offered in the catalogue filter (pounds, inclusive). */
export const PRICE_BANDS = {
  "under-50": { label: "Under £50", max: 49.99 },
  "50-100": { label: "£50 to £100", min: 50, max: 100 },
  "100-200": { label: "£100 to £200", min: 100.01, max: 200 },
  "200-plus": { label: "Over £200", min: 200.01 },
} as const satisfies Record<string, { label: string; min?: number; max?: number }>;
export type PriceBand = keyof typeof PRICE_BANDS;

/** Availability and price filters from the URL (?availability=in-stock&price=50-100). */
export function readFilters(sp: SP): Pick<ProductQuery, "inStock" | "minPrice" | "maxPrice"> {
  const band = first(sp.price);
  const range = band && band in PRICE_BANDS ? (PRICE_BANDS[band as PriceBand] as { min?: number; max?: number }) : undefined;
  return { inStock: first(sp.availability) === "in-stock" || undefined, minPrice: range?.min, maxPrice: range?.max };
}

/** The current sort and filter parameters, to carry across category links. */
export function keepQuery(sp: SP) {
  const q = new URLSearchParams();
  for (const k of ["sort", "availability", "price"]) {
    const v = first(sp[k]);
    if (v) q.set(k, v);
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}
