"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/state/store-state";
import { BagIcon, ChevronIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { MegaMenu } from "./mega-menu";
import { MobileMenu } from "./mobile-menu";
import type { NavDepartment } from "./nav-types";

export function Header({ departments, logoSrc }: { departments: NavDepartment[]; logoSrc?: string }) {
  const pathname = usePathname();
  const store = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(0);
  const lastCount = useRef(store.bagCount);
  const sentinel = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);

  // A soft shadow under the sticky header once the page has scrolled (observer, not a scroll listener).
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    setOpen(null);
    setMobileOpen(false);
  }, [pathname]);

  // A small pulse on the bag count when something is added.
  useEffect(() => {
    if (store.ready && store.bagCount > lastCount.current) setBump((n) => n + 1);
    lastCount.current = store.bagCount;
  }, [store.bagCount, store.ready]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Hover intent: a short delay so the menu doesn't flicker as the pointer crosses the bar.
  const hover = (handle: string | null, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(handle), delay);
  };

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));
  const current = departments.find((d) => d.handle === open);
  // The navigation row: New in, the departments (short labels), Sale.
  const shortName = (d: NavDepartment) => (d.handle === "wristwatches" ? "Watches" : d.name);
  const items: { href: string; label: string; dept?: NavDepartment }[] = [
    { href: "/new-arrivals", label: "New in" },
    ...departments.map((d) => ({ href: `/shop/${d.handle}`, label: shortName(d), dept: d })),
    { href: "/sale", label: "Sale" },
  ];
  const icon = "flex h-11 w-11 items-center justify-center transition-colors hover:text-muted";

  return (
    <>
      <span ref={sentinel} className="block h-0" aria-hidden />
      <header className={`sticky top-0 z-40 border-b bg-ground transition-[border-color,box-shadow] duration-300 ${scrolled || open ? "border-hairline" : "border-transparent lg:border-hairline"} ${scrolled && !open ? "shadow-[0_10px_24px_-22px_rgba(9,9,9,0.4)]" : ""}`} onMouseLeave={() => hover(null, 180)}>
        {/* Row 1: menu and search · wordmark · account, wishlist and bag */}
        <div className="container-lux grid h-14 grid-cols-[1fr_auto_1fr] items-center lg:h-[68px]">
          <div className="-ml-2.5 flex items-center" onMouseEnter={() => hover(null, 80)}>
            <button type="button" onClick={() => setMobileOpen(true)} className={icon} aria-label="Open menu" aria-expanded={mobileOpen}>
              <MenuIcon size={20} />
            </button>
            <Link href="/search" className={`${icon} lg:w-auto lg:gap-2.5 lg:px-2.5`} aria-label="Search">
              <SearchIcon size={20} />
              <span className="nav-text hidden text-[11px] lg:inline" aria-hidden>
                Search
              </span>
            </Link>
          </div>

          <Link href="/" className="justify-self-center" aria-label="POSH JEWELS, home" onMouseEnter={() => hover(null, 80)}>
            <Logo src={logoSrc} layout="responsive" className="text-[11px] min-[380px]:text-[12px] lg:text-[22px]" markClassName="h-7 w-auto lg:h-11" />
          </Link>

          <div className="-mr-2.5 flex items-center justify-end" onMouseEnter={() => hover(null, 80)}>
            <Link href="/account" className={`${icon} hidden lg:flex`} aria-label="Account">
              <UserIcon size={20} />
            </Link>
            <Link href="/wishlist" className={`${icon} relative`} aria-label={`Wishlist${store.wishlist.length ? `, ${store.wishlist.length} saved` : ""}`}>
              <HeartIcon size={20} />
              {store.ready && store.wishlist.length > 0 && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />}
            </Link>
            <button type="button" onClick={store.openBag} className={`${icon} relative`} aria-label={`Bag, ${store.bagCount} ${store.bagCount === 1 ? "item" : "items"}`}>
              <BagIcon size={20} />
              {store.ready && store.bagCount > 0 && (
                <span key={bump} className={`price absolute right-0.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-medium text-ground ${bump ? "pop" : ""}`}>
                  {store.bagCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Row 2 (desktop): the navigation row, with mega-menus on the departments */}
        <nav aria-label="Main" className="hidden border-t border-hairline lg:block">
          <ul className="flex h-11 items-center justify-center gap-10">
            {items.map((it) => (
              <li key={it.href} className="flex h-full items-center" onMouseEnter={() => hover(it.dept?.handle ?? null, it.dept ? 120 : 80)}>
                <Link
                  href={it.href}
                  className={`nav-text link-line`}
                  aria-current={active(it.href) ? "page" : undefined}
                >
                  {it.label}
                </Link>
                {it.dept && (
                  <button
                    type="button"
                    onClick={() => setOpen(open === it.dept!.handle ? null : it.dept!.handle)}
                    className="ml-1 flex h-8 w-5 items-center justify-center text-muted hover:text-ink"
                    aria-label={`${it.dept.name} menu`}
                    aria-expanded={open === it.dept.handle}
                  >
                    <ChevronIcon size={12} className={`transition-transform duration-300 ${open === it.dept.handle ? "rotate-180" : ""}`} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {current && (
          <div className="absolute inset-x-0 top-full hidden lg:block" onMouseEnter={() => hover(current.handle, 0)}>
            <MegaMenu department={current} onNavigate={() => setOpen(null)} />
          </div>
        )}
      </header>

      {/* Row 2 (phones and tablets): the same navigation as a sideways-scrolling row; it scrolls away with the page. */}
      <nav aria-label="Shop" className="border-b border-hairline bg-ground lg:hidden">
        <ul className="no-scrollbar container-lux flex h-11 items-center justify-between gap-6 overflow-x-auto">
          {items.map((it) => (
            <li key={it.href} className="shrink-0">
              <Link href={it.href} className={`nav-text block py-3 text-[11.5px] ${active(it.href) ? "border-b border-ink" : ""}`} aria-current={active(it.href) ? "page" : undefined}>
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {current && <div className="fade-in fixed inset-0 top-0 z-30 hidden bg-deep/60 lg:block" onMouseEnter={() => hover(null, 120)} onClick={() => setOpen(null)} aria-hidden />}

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} departments={departments} logoSrc={logoSrc} />
    </>
  );
}
