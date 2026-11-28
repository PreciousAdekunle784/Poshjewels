"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandImage } from "@/components/ui/brand-image";
import { ArrowIcon } from "@/components/ui/icons";
import type { NavDepartment } from "@/components/layout/nav-types";

/**
 * 3 — Shop by category. Department tabs switch the row of category tiles: one compact section
 * that still exposes all thirteen categories. Scrolls sideways on phones, a grid on desktop.
 */
export function CategoryTabs({ departments }: { departments: NavDepartment[] }) {
  const [active, setActive] = useState(departments[0]?.handle);
  const dept = departments.find((d) => d.handle === active) ?? departments[0];
  if (!dept) return null;
  return (
    <section className="py-14 lg:py-24" aria-labelledby="shop-by-category">
      <div className="container-lux">
        <div className="reveal mb-8 flex flex-col gap-5 lg:mb-11 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow text-stone">Shop by category</p>
            <h2 id="shop-by-category" className="display t-section mt-2">
              Find your piece
            </h2>
          </div>
          <div role="tablist" aria-label="Departments" className="flex gap-6 border-b border-line">
            {departments.map((d) => (
              <button
                key={d.handle}
                role="tab"
                type="button"
                aria-selected={d.handle === dept.handle}
                onClick={() => setActive(d.handle)}
                className={`-mb-px border-b pb-3 text-[14.5px] transition-colors ${d.handle === dept.handle ? "border-obsidian text-obsidian" : "border-transparent text-stone hover:text-obsidian"}`}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ul key={dept.handle} role="tabpanel" aria-label={dept.name} className="stagger no-scrollbar container-lux flex snap-x snap-mandatory gap-3 overflow-x-auto lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible scroll-px-4 md:scroll-px-8 xl:scroll-px-14">
        {dept.categories.map((c, i) => (
          <li key={c.handle} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-auto" style={{ "--i": i } as React.CSSProperties}>
            <Link href={`/shop/${dept.handle}/${c.handle}`} className="group block">
              <span className="zoom-frame relative block aspect-[3/4] overflow-hidden bg-ivory">
                <BrandImage asset={c.image} sizes="(min-width:1024px) 18vw, 44vw" compact />
              </span>
              <span className="mt-3 flex items-center justify-between gap-2">
                <span className="font-serif text-[21px] leading-tight">{c.name}</span>
                <ArrowIcon size={15} className="shrink-0 -translate-x-1 opacity-0 transition-[opacity,transform] duration-500 group-hover:translate-x-0 group-hover:opacity-100" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
