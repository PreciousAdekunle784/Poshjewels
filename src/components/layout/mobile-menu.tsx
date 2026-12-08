"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandImage } from "@/components/ui/brand-image";
import { ArrowIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { site } from "@/content/site";
import type { NavDepartment } from "./nav-types";

/**
 * Mobile departments sheet. Departments are large serif rows; tapping one opens its categories
 * as thumbnail rows, so the hierarchy reads at a glance. Closes with the X, the backdrop or Escape.
 */
export function MobileMenu({ open, onClose, departments, logoSrc }: { open: boolean; onClose: () => void; departments: NavDepartment[]; logoSrc?: string }) {
  const [expanded, setExpanded] = useState<string | null>(departments[0]?.handle ?? null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-deep/70 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        className={`absolute inset-y-0 left-0 flex w-[88%] max-w-[400px] flex-col bg-ground transition-transform duration-500 ease-[var(--ease-lux)] ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-hairline px-4">
          <Logo src={logoSrc} className="text-[15px]" markClassName="h-8 w-auto" />
          <button type="button" onClick={onClose} className="-mr-2 flex h-11 w-11 items-center justify-center" aria-label="Close menu">
            <CloseIcon size={22} />
          </button>
        </div>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 pb-[calc(24px+env(safe-area-inset-bottom))]">
          <ul>
            {departments.map((d) => {
              const isOpen = expanded === d.handle;
              return (
                <li key={d.handle} className="border-b border-hairline">
                  <button type="button" onClick={() => setExpanded(isOpen ? null : d.handle)} className="flex w-full items-center justify-between py-4 text-left" aria-expanded={isOpen}>
                    <span className="caps text-[26px]">{d.handle === "wristwatches" ? "Watches" : d.name}</span>
                    <PlusIcon size={18} className={`transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="pb-5">
                      <ul className="stagger grid gap-1">
                        {d.categories.map((c, i) => (
                          <li key={c.handle} style={{ "--i": i } as React.CSSProperties}>
                            <Link href={`/shop/${d.handle}/${c.handle}`} onClick={onClose} className="flex items-center gap-3 py-1.5">
                              <span className="relative h-14 w-11 shrink-0 overflow-hidden">
                                <BrandImage asset={c.image} sizes="44px" compact className="[&_span]:hidden" />
                              </span>
                              <span className="text-[15px]">{c.name}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <Link href={`/shop/${d.handle}`} onClick={onClose} className="link-arrow mt-4">
                        Shop all {d.name.toLowerCase()} <ArrowIcon size={15} />
                      </Link>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <ul className="mt-6 grid gap-1">
            {[
              ["/new-arrivals", "New in"],
              ["/shop", "Shop the collection"],
              ["/sale", "Sale"],
              ["/about", "Our story"],
              ["/wishlist", "Wishlist"],
              ["/account", "Account"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} onClick={onClose} className="block py-2.5 text-[15px]">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-hairline pt-5 text-[13px] text-muted">
            {site.region.country} · {site.region.symbol} {site.region.currency}
          </p>
        </nav>
      </div>
    </div>
  );
}
