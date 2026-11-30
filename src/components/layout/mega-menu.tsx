"use client";

import Link from "next/link";
import { BrandImage } from "@/components/ui/brand-image";
import { ArrowIcon } from "@/components/ui/icons";
import type { NavDepartment } from "./nav-types";

/** Department mega-menu: title and categories on the left, two campaign images on the right. */
export function MegaMenu({ department, onNavigate }: { department: NavDepartment; onNavigate: () => void }) {
  const features = department.categories.slice(0, 2);
  return (
    <div key={department.handle} className="mega-in border-t border-hairline bg-ground" role="region" aria-label={`${department.name} menu`}>
      <div className="container-lux grid grid-cols-12 gap-8 py-10">
        <div className="col-span-3">
          <p className="eyebrow text-gold">{department.tagline}</p>
          <p className="caps mt-3 text-[38px]">{department.handle === "wristwatches" ? "Watches" : department.name}</p>
          <p className="mt-3 max-w-[30ch] text-[14px] leading-relaxed text-muted">{department.description}</p>
          <Link href={`/shop/${department.handle}`} onClick={onNavigate} className="link-arrow mt-6">
            Shop all {department.name.toLowerCase()} <ArrowIcon size={15} />
          </Link>
        </div>
        <ul className="stagger col-span-3 col-start-5 grid content-start gap-1 border-l border-hairline pl-8">
          {department.categories.map((c, i) => (
            <li key={c.handle} style={{ "--i": i } as React.CSSProperties}>
              <Link href={`/shop/${department.handle}/${c.handle}`} onClick={onNavigate} className="link-line inline-block py-1.5 text-[15px]">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
        <div className="stagger col-span-5 col-start-8 grid grid-cols-2 gap-4">
          {features.map((c, i) => (
            <Link key={c.handle} style={{ "--i": i + 2 } as React.CSSProperties} href={`/shop/${department.handle}/${c.handle}`} onClick={onNavigate} className="group block">
              <span className="zoom-frame relative block aspect-[4/5] overflow-hidden">
                <BrandImage asset={c.image} sizes="20vw" compact />
              </span>
              <span className="mt-3 flex items-center justify-between text-[14px]">
                {c.name}
                <ArrowIcon size={15} className="transition-transform duration-500 group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
