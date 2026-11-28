import { SORTS, type SortKey } from "./commerce/types";

export type SearchParams = Promise<{ [k: string]: string | string[] | undefined }>;

export function readSort(sp: { [k: string]: string | string[] | undefined }): SortKey | undefined {
  const v = Array.isArray(sp.sort) ? sp.sort[0] : sp.sort;
  return v && v in SORTS ? (v as SortKey) : undefined;
}
