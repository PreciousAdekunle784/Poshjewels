"use client";

import type { ImageAsset } from "@/lib/commerce/types";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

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
  /** First product image, for the bag thumbnail. */
  image?: ImageAsset;
};

/** A short confirmation shown after an action (added to bag, saved to wishlist). */
export type Toast = { id: number; message: string; action?: "bag" | "wishlist" };

type StoreState = {
  ready: boolean;
  bag: BagLine[];
  bagCount: number;
  subtotal: number;
  bagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  /** Adds a line. Opens the bag by default; pass `{ open: false }` to confirm with a toast instead. */
  addToBag: (line: Omit<BagLine, "quantity">, quantity?: number, opts?: { open?: boolean }) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeFromBag: (variantId: string) => void;
  /** Empties the bag (after a verified payment). */
  clearBag: () => void;
  wishlist: string[];
  toggleWishlist: (handle: string) => void;
  isWishlisted: (handle: string) => boolean;
  toast: Toast | null;
  notify: (message: string, action?: Toast["action"]) => void;
  dismissToast: () => void;
};

const Ctx = createContext<StoreState | null>(null);
// v3: variant ids are now database ids.
const BAG_KEY = "pj_bag_v3";
const WISH_KEY = "pj_wishlist_v3";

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
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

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
  const dismissToast = useCallback(() => {
    window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);
  const notify = useCallback((message: string, action?: Toast["action"]) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, action });
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);
  const addToBag = useCallback(
    (line: Omit<BagLine, "quantity">, quantity = 1, opts?: { open?: boolean }) => {
      setBag((prev) => {
        const existing = prev.find((l) => l.variantId === line.variantId);
        if (existing) return prev.map((l) => (l.variantId === line.variantId ? { ...l, quantity: Math.min(20, l.quantity + quantity) } : l));
        return [...prev, { ...line, quantity: Math.min(20, quantity) }];
      });
      if (opts?.open === false) notify(`${line.title}${line.variantTitle ? `, ${line.variantTitle}` : ""} added to your bag`, "bag");
      else setBagOpen(true);
    },
    [notify],
  );
  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setBag((prev) => prev.flatMap((l) => (l.variantId !== variantId ? [l] : quantity <= 0 ? [] : [{ ...l, quantity: Math.min(20, quantity) }])));
  }, []);
  const clearBag = useCallback(() => setBag([]), []);
  const removeFromBag = useCallback((variantId: string) => setBag((prev) => prev.filter((l) => l.variantId !== variantId)), []);
  const toggleWishlist = useCallback(
    (handle: string) => {
      const saved = wishlist.includes(handle);
      setWishlist((prev) => (prev.includes(handle) ? prev.filter((h) => h !== handle) : [handle, ...prev]));
      notify(saved ? "Removed from your wishlist" : "Saved to your wishlist", saved ? undefined : "wishlist");
    },
    [wishlist, notify],
  );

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
      clearBag,
      wishlist,
      toggleWishlist,
      isWishlisted: (h: string) => wishlist.includes(h),
      toast,
      notify,
      dismissToast,
    }),
    [ready, bag, bagOpen, openBag, closeBag, addToBag, setQuantity, removeFromBag, clearBag, wishlist, toggleWishlist, toast, notify, dismissToast],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreStateProvider");
  return ctx;
}
