"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/components/state/store-state";
import { BagIcon, HomeIcon, SearchIcon, UserIcon } from "@/components/ui/icons";

/**
 * Fixed bottom navigation for phones and small tablets. It sits above the device safe area, and
 * the body carries matching bottom padding (see globals.css) so it never covers content.
 */
export function BottomNav() {
  const pathname = usePathname();
  const store = useStore();
  const item = "relative flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] tracking-[0.03em] transition-colors";
  // Active: full ink plus a short gold rule above the icon.
  const tone = (on: boolean) => (on ? "text-obsidian font-medium before:absolute before:left-1/2 before:top-0 before:h-[2px] before:w-6 before:-translate-x-1/2 before:bg-gold" : "text-stone");
  const onSearch = pathname === "/search";
  const onAccount = pathname.startsWith("/account");
  const onHome = pathname === "/" && !store.bagOpen;
  return (
    <nav aria-label="Shortcuts" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="flex h-[var(--bottom-nav)]">
        <li className="flex flex-1">
          <Link href="/" className={`${item} ${tone(onHome)}`} aria-current={pathname === "/" ? "page" : undefined}>
            <HomeIcon size={21} />
            Home
          </Link>
        </li>
        <li className="flex flex-1">
          <Link href="/search" className={`${item} ${tone(onSearch && !store.bagOpen)}`} aria-current={onSearch ? "page" : undefined}>
            <SearchIcon size={21} />
            Search
          </Link>
        </li>
        <li className="flex flex-1">
          <button type="button" onClick={store.bagOpen ? store.closeBag : store.openBag} aria-expanded={store.bagOpen} className={`${item} ${tone(store.bagOpen)}`} aria-label={`Cart, ${store.bagCount} ${store.bagCount === 1 ? "item" : "items"}`}>
            <span className="relative">
              <BagIcon size={21} />
              {store.ready && store.bagCount > 0 && (
                <span key={store.bagCount} className="pop price absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-medium text-obsidian">{store.bagCount}</span>
              )}
            </span>
            Cart
          </button>
        </li>
        <li className="flex flex-1">
          <Link href="/account" className={`${item} ${tone(onAccount && !store.bagOpen)}`} aria-current={onAccount ? "page" : undefined}>
            <UserIcon size={21} />
            Profile
          </Link>
        </li>
      </ul>
    </nav>
  );
}
