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
  const item = "flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-medium tracking-[0.04em]";
  const tone = (on: boolean) => (on ? "text-obsidian" : "text-stone");
  return (
    <nav aria-label="Shortcuts" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="flex h-[var(--bottom-nav)]">
        <li className="flex flex-1">
          <Link href="/" className={`${item} ${tone(pathname === "/")}`} aria-current={pathname === "/" ? "page" : undefined}>
            <HomeIcon size={21} />
            Home
          </Link>
        </li>
        <li className="flex flex-1">
          <Link href="/search" className={`${item} ${tone(pathname === "/search")}`} aria-current={pathname === "/search" ? "page" : undefined}>
            <SearchIcon size={21} />
            Search
          </Link>
        </li>
        <li className="flex flex-1">
          <button type="button" onClick={store.openBag} className={`${item} ${tone(store.bagOpen)} relative`} aria-label={`Cart, ${store.bagCount} ${store.bagCount === 1 ? "item" : "items"}`}>
            <span className="relative">
              <BagIcon size={21} />
              {store.ready && store.bagCount > 0 && (
                <span className="price absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center bg-gold px-1 text-[10px] font-semibold text-obsidian">{store.bagCount}</span>
              )}
            </span>
            Cart
          </button>
        </li>
        <li className="flex flex-1">
          <Link href="/account" className={`${item} ${tone(pathname.startsWith("/account"))}`} aria-current={pathname.startsWith("/account") ? "page" : undefined}>
            <UserIcon size={21} />
            Profile
          </Link>
        </li>
      </ul>
    </nav>
  );
}
