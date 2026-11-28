"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, FilterIcon } from "@/components/ui/icons";
import { PRICE_BANDS } from "@/lib/params";

/**
 * Availability and price filters. A dropdown panel on desktop, a bottom sheet on phones (above the
 * bottom navigation). Changes apply immediately through the URL, so results are shareable.
 */
export function FilterControl({ resultCount }: { resultCount: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  // On phones the sheet renders into <body>, outside the sticky toolbar's stacking context, so it
  // covers the bottom navigation instead of sitting beneath it.
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const panel = useRef<HTMLDivElement>(null);
  // Local copies update instantly; the URL (and results) follow. Re-synced when the URL changes.
  const [inStock, setInStock] = useState(params.get("availability") === "in-stock");
  const [price, setPrice] = useState(params.get("price") ?? "");
  useEffect(() => {
    setInStock(params.get("availability") === "in-stock");
    setPrice(params.get("price") ?? "");
  }, [params]);
  const activeCount = Number(inStock) + Number(Boolean(price && price in PRICE_BANDS));

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const clear = () => {
    setInStock(false);
    setPrice("");
    const next = new URLSearchParams(params.toString());
    next.delete("availability");
    next.delete("price");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-filter-toggle]")) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    const mobile = window.matchMedia("(max-width: 1023px)").matches;
    const prev = document.body.style.overflow;
    if (mobile) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const sheet = (
    <>
      <div className="fade-in fixed inset-0 z-[74] bg-obsidian/35 lg:hidden" aria-hidden onClick={() => setOpen(false)} />
      <div
          ref={panel}
          id="filters"
          role="dialog"
          aria-label="Filters"
          className="sheet-up fixed inset-x-0 bottom-0 z-[75] max-h-[85svh] overflow-y-auto bg-white px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-5 lg:absolute lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-full lg:mt-2 lg:w-[320px] lg:border lg:border-line lg:p-6 lg:shadow-[0_18px_50px_-24px_rgba(9,9,9,0.35)]"
        >
          <div className="flex items-center justify-between">
            <p className="display text-[26px]">Filter</p>
            <button type="button" onClick={() => setOpen(false)} className="-mr-2 flex h-10 w-10 items-center justify-center" aria-label="Close filters">
              <CloseIcon size={20} />
            </button>
          </div>

          <fieldset className="mt-5 border-t border-line pt-5">
            <legend className="sr-only">Availability</legend>
            <p className="text-[13px] text-stone" aria-hidden>
              Availability
            </p>
            <label className="mt-3 flex cursor-pointer items-center justify-between gap-4 text-[14.5px]">
              In stock only
              <input type="checkbox" checked={inStock} onChange={(e) => {
                  setInStock(e.target.checked);
                  update("availability", e.target.checked ? "in-stock" : null);
                }} className="h-[18px] w-[18px] accent-obsidian" />
            </label>
          </fieldset>

          <fieldset className="mt-6 border-t border-line pt-5">
            <legend className="sr-only">Price</legend>
            <p className="text-[13px] text-stone" aria-hidden>
              Price
            </p>
            <div className="mt-2 grid">
              {[["", "Any price"] as const, ...Object.entries(PRICE_BANDS).map(([k, v]) => [k, v.label] as const)].map(([value, label]) => (
                <label key={value || "any"} className="flex cursor-pointer items-center justify-between gap-4 py-1.5 text-[14.5px]">
                  {label}
                  <input type="radio" name="price" value={value} checked={price === value || (!value && !(price in PRICE_BANDS))} onChange={() => {
                    setPrice(value);
                    update("price", value || null);
                  }} className="h-[18px] w-[18px] accent-obsidian" />
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 flex gap-2 border-t border-line pt-5">
            <button type="button" onClick={clear} disabled={!activeCount} className="btn btn-outline flex-1 px-4">
              Clear
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-dark flex-1 px-4">
              Show {resultCount} {resultCount === 1 ? "piece" : "pieces"}
            </button>
          </div>
        </div>
    </>
  );

  return (
    <div className="relative">
      <button type="button" data-filter-toggle onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="filters" className="flex items-center gap-2 py-2 text-[13.5px]">
        <FilterIcon size={17} />
        Filter
        {activeCount > 0 && <span className="price flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-obsidian px-1 text-[10.5px] text-ivory">{activeCount}</span>}
      </button>

      {open && (mobile ? createPortal(sheet, document.body) : sheet)}
    </div>
  );
}
