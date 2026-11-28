"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SORTS, type SortKey } from "@/lib/commerce/types";
import { ChevronIcon } from "@/components/ui/icons";

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = (params.get("sort") as SortKey) ?? "featured";
  return (
    <label className="relative flex items-center gap-2 text-[13.5px]">
      <span className="text-stone">Sort</span>
      <select
        value={current in SORTS ? current : "featured"}
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          if (e.target.value === "featured") next.delete("sort");
          else next.set("sort", e.target.value);
          const qs = next.toString();
          router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        }}
        className="cursor-pointer appearance-none bg-transparent py-2 pr-5 font-medium outline-none"
      >
        {Object.entries(SORTS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <ChevronIcon size={14} className="pointer-events-none absolute right-0" />
    </label>
  );
}
