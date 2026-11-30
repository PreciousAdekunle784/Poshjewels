"use client";

import Link from "next/link";
import type { Product } from "@/lib/commerce/types";
import { useStore } from "@/components/state/store-state";
import { ProductCard } from "@/components/product/product-card";

export function WishlistView({ products, categoryNames }: { products: Product[]; categoryNames: Record<string, string | undefined> }) {
  const store = useStore();
  if (!store.ready) return <div className="min-h-[40vh]" />;
  const saved = store.wishlist.map((h) => products.find((p) => p.handle === h)).filter(Boolean) as Product[];
  if (!saved.length) {
    return (
      <div className="py-12">
        <p className="caps text-[28px]">Nothing saved yet</p>
        <p className="mt-2 text-muted">Tap the heart on any piece to keep it here.</p>
        <Link href="/new-arrivals" className="btn btn-dark mt-7">
          Shop new arrivals
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 xl:grid-cols-4 xl:gap-5">
      {saved.map((p) => (
        <li key={p.id} className="h-full">
          <ProductCard product={p} categoryName={categoryNames[p.id]} />
        </li>
      ))}
    </ul>
  );
}
