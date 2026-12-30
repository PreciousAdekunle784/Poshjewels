import type { Address } from "@/db/schema";
import { COUNTRIES } from "@/lib/geo";

/** True when the order is collected from a bus stop rather than delivered. */
export const isCollection = (a: Pick<Address, "kind"> | null | undefined) => a?.kind === "collection";

/** The address (or collection point) as display lines, without the extra details. */
export function addressLines(a: Address): string[] {
  if (isCollection(a)) return [a.line1, [a.city, a.postcode].filter(Boolean).join(", ")].filter(Boolean);
  return [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(", "), a.postcode, COUNTRIES[a.country] ?? a.country].filter((l): l is string => Boolean(l));
}

/** One line, e.g. for lists and the CSV export. */
export const addressOneLine = (a: Address) => addressLines(a).join(", ");

/** Extra details to show under the address: the nearest bus stop, or where and when to collect. */
export function addressDetails(a: Address): { label: string; value: string }[] {
  if (isCollection(a)) {
    return [
      a.directions ? { label: "Where to meet", value: a.directions } : null,
      a.times ? { label: "Collection times", value: a.times } : null,
    ].filter((d): d is { label: string; value: string } => d !== null);
  }
  return a.busStop ? [{ label: "Nearest bus stop", value: a.busStop }] : [];
}

/** Order-status wording: collection orders are "ready to collect" and "collected", not dispatched. */
export function fulfilmentLabel(status: string, collection: boolean): string {
  if (collection && status === "ready") return "Ready for collection";
  if (collection && status === "delivered") return "Collected";
  return ({ new: "New order", processing: "Processing", ready: "Ready for dispatch", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" } as Record<string, string>)[status] ?? status;
}
