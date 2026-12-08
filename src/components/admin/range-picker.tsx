import Link from "next/link";
import { RANGE_LABELS, type RangeKey } from "@/lib/server/analytics";

/** Period selector (links, so the state lives in the URL and can be shared). */
export function RangePicker({ basePath, current, keys, custom, from, to }: { basePath: string; current: RangeKey; keys: RangeKey[]; custom?: boolean; from?: string; to?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap rounded-lg border border-adm-line bg-white p-0.5">
        {keys.map((k) => (
          <Link key={k} href={`${basePath}?range=${k}`} aria-current={current === k ? "true" : undefined} className={`rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${current === k ? "bg-[#16130f] text-white" : "text-neutral-600 hover:text-neutral-900"}`}>
            {RANGE_LABELS[k]}
          </Link>
        ))}
      </div>
      {custom && (
        <form action={basePath} className="flex items-center gap-1.5">
          <input type="hidden" name="range" value="custom" />
          <label className="sr-only" htmlFor="rf">From</label>
          <input id="rf" type="date" name="from" defaultValue={from} className="adm-input min-h-9 w-auto py-1 text-[12.5px]" />
          <span className="text-neutral-400">–</span>
          <label className="sr-only" htmlFor="rt">To</label>
          <input id="rt" type="date" name="to" defaultValue={to} className="adm-input min-h-9 w-auto py-1 text-[12.5px]" />
          <button className="adm-btn adm-btn-secondary adm-btn-sm">Apply</button>
        </form>
      )}
    </div>
  );
}
