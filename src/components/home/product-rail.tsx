"use client";

import { useRef } from "react";
import type { Product } from "@/lib/commerce/types";
import { ProductCard } from "@/components/product/product-card";
import { ArrowIcon } from "@/components/ui/icons";

/** 7 — Best sellers as a horizontal rail, so it reads differently from the new-arrivals grid. */
export function ProductRail({ id, eyebrow, title, products, categoryNames }: { id: string; eyebrow: string; title: string; products: Product[]; categoryNames: Record<string, string | undefined> }) {
  const ref = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  if (!products.length) return null;
  return (
    <section className="py-14 lg:py-24" aria-labelledby={id}>
      <div className="reveal container-lux mb-8 flex items-end justify-between gap-6 lg:mb-11">
        <div>
          <p className="eyebrow text-stone">{eyebrow}</p>
          <h2 id={id} className="display t-section mt-2">
            {title}
          </h2>
        </div>
        <div className="hidden gap-2 lg:flex">
          <button type="button" onClick={() => scroll(-1)} className="flex h-11 w-11 items-center justify-center border border-line transition-colors hover:border-obsidian" aria-label={`Previous ${title.toLowerCase()}`}>
            <ArrowIcon size={17} className="rotate-180" />
          </button>
          <button type="button" onClick={() => scroll(1)} className="flex h-11 w-11 items-center justify-center border border-line transition-colors hover:border-obsidian" aria-label={`More ${title.toLowerCase()}`}>
            <ArrowIcon size={17} />
          </button>
        </div>
      </div>
      <ul ref={ref} aria-labelledby={id} className="no-scrollbar container-lux flex snap-x snap-mandatory gap-3 overflow-x-auto md:gap-5 scroll-px-4 md:scroll-px-8 xl:scroll-px-14">
        {products.map((p) => (
          <li key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] xl:w-[calc((100%-3*1.25rem)/4)]">
            <ProductCard product={p} categoryName={categoryNames[p.id]} sizes="(min-width:1280px) 23vw, (min-width:640px) 31vw, 46vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
