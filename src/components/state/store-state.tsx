"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * Bag and wishlist, kept in this browser until the commerce backend is connected.
 * When Medusa arrives, the bag moves to a server-side cart; components keep using this hook.
 */
export type BagLine = {
  variantId: string;
  handle: string;
  title: string;
  variantTitle: string | null;
  price: number;
  quantity: number;
};

type StoreState = {
  ready: boolean;
  bag: BagLine[];
  bagCount: number;
  subtotal: number;
  bagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  addToBag: (line: Omit<BagLine, "quantity">, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeFromBag: (variantId: string) => void;
  wishlist: string[];
  toggleWishlist: (handle: string) => void;
  isWishlisted: (handle: string) => boolean;
};

const Ctx = createContext<StoreState | null>(null);
const BAG_KEY = "pj_bag_v1";
const WISH_KEY = "pj_wishlist_v1";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: state lasts for this visit */
  }
}

export function StoreStateProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [bag, setBag] = useState<BagLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    setBag(load<BagLine[]>(BAG_KEY, []).filter((l) => l && typeof l.variantId === "string"));
    setWishlist(load<string[]>(WISH_KEY, []).filter((h) => typeof h === "string"));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) save(BAG_KEY, bag);
  }, [bag, ready]);
  useEffect(() => {
    if (ready) save(WISH_KEY, wishlist);
  }, [wishlist, ready]);

  const openBag = useCallback(() => setBagOpen(true), []);
  const closeBag = useCallback(() => setBagOpen(false), []);
  const addToBag = useCallback((line: Omit<BagLine, "quantity">, quantity = 1) => {
    setBag((prev) => {
      const existing = prev.find((l) => l.variantId === line.variantId);
      if (existing) return prev.map((l) => (l.variantId === line.variantId ? { ...l, quantity: Math.min(20, l.quantity + quantity) } : l));
      return [...prev, { ...line, quantity }];
    });
    setBagOpen(true);
  }, []);
  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setBag((prev) => prev.flatMap((l) => (l.variantId !== variantId ? [l] : quantity <= 0 ? [] : [{ ...l, quantity: Math.min(20, quantity) }])));
  }, []);
  const removeFromBag = useCallback((variantId: string) => setBag((prev) => prev.filter((l) => l.variantId !== variantId)), []);
  const toggleWishlist = useCallback((handle: string) => setWishlist((prev) => (prev.includes(handle) ? prev.filter((h) => h !== handle) : [handle, ...prev])), []);

  const value = useMemo<StoreState>(
    () => ({
      ready,
      bag,
      bagCount: bag.reduce((n, l) => n + l.quantity, 0),
      subtotal: bag.reduce((n, l) => n + l.quantity * l.price, 0),
      bagOpen,
      openBag,
      closeBag,
      addToBag,
      setQuantity,
      removeFromBag,
      wishlist,
      toggleWishlist,
      isWishlisted: (h: string) => wishlist.includes(h),
    }),
    [ready, bag, bagOpen, openBag, closeBag, addToBag, setQuantity, removeFromBag, wishlist, toggleWishlist],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreStateProvider");
  return ctx;
}
