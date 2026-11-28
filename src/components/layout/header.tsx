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

export function Header({ departments }: { departments: NavDepartment[] }) {
  const pathname = usePathname();
  const store = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(0);
  const lastCount = useRef(store.bagCount);
  const sentinel = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);

  // Hairline under the header once the page has scrolled (observer, not a scroll listener).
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

  return (
    <>
      <span ref={sentinel} className="block h-0" aria-hidden />
      {/* Compact on scroll (desktop): the header is sticky at -16px, so 60px of its 76px stay in view, and the
          row shifts down by half that with a transform. No height change, so nothing below it moves. */}
      <header
        className={`sticky top-0 z-40 border-b bg-white transition-[border-color,box-shadow] duration-300 lg:top-[-16px] ${scrolled || open ? "border-line" : "border-transparent"} ${scrolled && !open ? "lg:shadow-[0_8px_24px_-20px_rgba(9,9,9,0.35)]" : ""}`}
        onMouseLeave={() => hover(null, 180)}
      >
        <div className={`container-lux grid h-[60px] grid-cols-[1fr_auto_1fr] items-center transition-transform duration-500 ease-[var(--ease-lux)] lg:h-[76px] ${scrolled ? "lg:translate-y-2" : ""}`}>
          {/* Left: mobile menu button / desktop primary navigation */}
          <div className="flex items-center">
            {/* Phones: two controls each side of the wordmark, matched in size and spacing. */}
            <button type="button" onClick={() => setMobileOpen(true)} className="-ml-2.5 flex h-11 w-11 items-center justify-center lg:hidden" aria-label="Open menu" aria-expanded={mobileOpen}>
              <MenuIcon size={20} />
            </button>
            <Link href="/search" className="flex h-11 w-11 items-center justify-center lg:hidden" aria-label="Search">
              <SearchIcon size={20} />
            </Link>
            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex items-center gap-7">
                <li>
                  <Link href="/new-arrivals" className="nav-text link-line" aria-current={active("/new-arrivals") ? "page" : undefined} onMouseEnter={() => hover(null, 80)}>
                    New arrivals
                  </Link>
                </li>
                {departments.map((d) => (
                  <li key={d.handle} onMouseEnter={() => hover(d.handle, 120)}>
                    <span className="flex items-center gap-1">
                      <Link href={`/shop/${d.handle}`} className="nav-text link-line" aria-current={active(`/shop/${d.handle}`) ? "page" : undefined}>
                        {d.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setOpen(open === d.handle ? null : d.handle)}
                        className="flex h-8 w-6 items-center justify-center text-stone hover:text-obsidian"
                        aria-label={`${d.name} menu`}
                        aria-expanded={open === d.handle}
                      >
                        <ChevronIcon size={14} className={`transition-transform duration-300 ${open === d.handle ? "rotate-180" : ""}`} />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <Link href="/" className={`origin-center transition-transform duration-500 ease-[var(--ease-lux)] ${scrolled ? "lg:scale-[0.88]" : ""}`} aria-label="POSH JEWEL, home" onMouseEnter={() => hover(null, 80)}>
            <Logo className="text-[16px] min-[380px]:text-[18px] sm:text-[21px] lg:text-[25px]" />
          </Link>

          {/* Right: secondary links and controls */}
          <div className="flex items-center justify-end lg:gap-7">
            <nav aria-label="Secondary" className="hidden lg:block" onMouseEnter={() => hover(null, 80)}>
              <ul className="flex items-center gap-7">
                <li>
                  <Link href="/about" className="nav-text link-line" aria-current={active("/about") ? "page" : undefined}>
                    About
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="flex items-center lg:gap-1">
              <Link href="/search" className="hidden h-11 w-11 items-center justify-center lg:flex" aria-label="Search">
                <SearchIcon size={20} />
              </Link>
              <Link href="/account" className="hidden h-11 w-11 items-center justify-center lg:flex" aria-label="Account">
                <UserIcon size={20} />
              </Link>
              <Link href="/wishlist" className="relative flex h-11 w-11 items-center justify-center" aria-label={`Wishlist${store.wishlist.length ? `, ${store.wishlist.length} saved` : ""}`}>
                <HeartIcon size={20} />
                {store.ready && store.wishlist.length > 0 && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />}
              </Link>
              <button type="button" onClick={store.openBag} className="relative -mr-2.5 flex h-11 w-11 items-center justify-center" aria-label={`Bag, ${store.bagCount} ${store.bagCount === 1 ? "item" : "items"}`}>
                <BagIcon size={20} />
                {store.ready && store.bagCount > 0 && (
                  <span key={bump} className={`price absolute right-0.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-obsidian px-1 text-[10px] font-medium text-ivory ${bump ? "pop" : ""}`}>
                    {store.bagCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop mega-menu */}
        {current && (
          <div className="absolute inset-x-0 top-full hidden lg:block" onMouseEnter={() => hover(current.handle, 0)}>
            <MegaMenu department={current} onNavigate={() => setOpen(null)} />
          </div>
        )}
      </header>
      {current && <div className="fade-in fixed inset-0 top-0 z-30 hidden bg-obsidian/20 lg:block" onMouseEnter={() => hover(null, 120)} onClick={() => setOpen(null)} aria-hidden />}

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} departments={departments} />
    </>
  );
}
