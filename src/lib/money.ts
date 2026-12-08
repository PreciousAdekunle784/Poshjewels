/** Money helpers. The database stores minor units (pence); the storefront shows major units. */
const formatters = new Map<string, Intl.NumberFormat>();
const fmt = (currency: string, fraction: boolean) => {
  const key = `${currency}:${fraction}`;
  if (!formatters.has(key)) formatters.set(key, new Intl.NumberFormat("en-GB", { style: "currency", currency, minimumFractionDigits: fraction ? 2 : 0, maximumFractionDigits: fraction ? 2 : 0 }));
  return formatters.get(key)!;
};

/** 6800 → "£68"; 6850 → "£68.50". */
export function formatPence(pence: number, currency = "GBP") {
  return fmt(currency, pence % 100 !== 0).format(pence / 100);
}
export const toPence = (major: number) => Math.round(major * 100);
export const fromPence = (pence: number) => pence / 100;

/** Parses a form value like "68", "68.5", "£1,200.00" into pence, or null. */
export function parseMoney(input: FormDataEntryValue | null | undefined): number | null {
  const s = String(input ?? "").replace(/[£$₦,\s]/g, "");
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return toPence(Number(s));
}
